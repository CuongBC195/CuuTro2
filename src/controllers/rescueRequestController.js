const RescueRequest = require('../models/RescueRequest');
const RescueTeam = require('../models/RescueTeam');
const path = require('path');

// @desc    Tạo yêu cầu cứu trợ mới
// @route   POST /api/rescue-requests
// @access  Public
const createRescueRequest = async (req, res) => {
    try {
        // Xử lý images từ uploaded files
        let images = [];
        if (req.files && req.files.length > 0) {
            images = req.files.map(file => `/uploads/${file.filename}`);
        }

        // Tạo rescue request với images
        const rescueRequestData = {
            ...req.body,
            images: images
        };

        const rescueRequest = await RescueRequest.create(rescueRequestData);

        // Populate thông tin để trả về đầy đủ
        await rescueRequest.populate('assignedTeam', 'name type contactPhone');

        res.status(201).json({
            success: true,
            message: 'Rescue request created successfully',
            data: rescueRequest
        });
    } catch (error) {
        console.error('Error creating rescue request:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create rescue request',
            details: [error.message]
        });
    }
};

// @desc    Lấy danh sách yêu cầu cứu trợ với bộ lọc
// @route   GET /api/rescue-requests
// @access  Public
const getRescueRequests = async (req, res) => {
    try {
        const {
            status,
            urgencyLevel,
            province,
            district,
            needs,
            latitude,
            longitude,
            radius,
            limit,
            page,
            sortBy,
            sortOrder
        } = req.query;

        // Xây dựng filter query
        let filter = {};

        if (status) {
            filter.status = status;
        }

        if (urgencyLevel) {
            filter.urgencyLevel = urgencyLevel;
        }

        if (province) {
            filter['location.province'] = new RegExp(province, 'i');
        }

        if (district) {
            filter['location.district'] = new RegExp(district, 'i');
        }

        if (needs) {
            const needsArray = Array.isArray(needs) ? needs : [needs];
            filter.needs = { $in: needsArray };
        }

        // Geospatial query nếu có coordinates
        if (latitude && longitude) {
            filter.location = {
                $near: {
                    $geometry: {
                        type: 'Point',
                        coordinates: [parseFloat(longitude), parseFloat(latitude)]
                    },
                    $maxDistance: (radius || 10) * 1000 // Convert km to meters
                }
            };
        }

        // Pagination
        const pageNumber = parseInt(page) || 1;
        const limitNumber = parseInt(limit) || 20;
        const skip = (pageNumber - 1) * limitNumber;

        // Sorting
        let sort = {};
        const sortField = sortBy || 'priority';
        const sortDirection = sortOrder === 'asc' ? 1 : -1;
        sort[sortField] = sortDirection;

        // Nếu sort theo priority, thêm createdAt để break ties
        if (sortField === 'priority') {
            sort.createdAt = -1;
        }

        // Execute query
        const rescueRequests = await RescueRequest
            .find(filter)
            .populate('assignedTeam', 'name type contactPhone status')
            .sort(sort)
            .skip(skip)
            .limit(limitNumber)
            .lean();

        // Count total documents for pagination
        const total = await RescueRequest.countDocuments(filter);

        // Calculate pagination info
        const totalPages = Math.ceil(total / limitNumber);
        const hasNextPage = pageNumber < totalPages;
        const hasPrevPage = pageNumber > 1;

        res.status(200).json({
            success: true,
            data: rescueRequests,
            pagination: {
                current: pageNumber,
                total: totalPages,
                count: rescueRequests.length,
                totalRecords: total,
                hasNext: hasNextPage,
                hasPrev: hasPrevPage,
                limit: limitNumber
            },
            filters: {
                status,
                urgencyLevel,
                province,
                district,
                needs,
                location: latitude && longitude ? { latitude, longitude, radius } : null
            }
        });
    } catch (error) {
        console.error('Error fetching rescue requests:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch rescue requests',
            details: [error.message]
        });
    }
};

// @desc    Lấy chi tiết một yêu cầu cứu trợ
// @route   GET /api/rescue-requests/:id
// @access  Public
const getRescueRequest = async (req, res) => {
    try {
        const rescueRequest = await RescueRequest
            .findById(req.params.id)
            .populate('assignedTeam', 'name type contactPhone contactEmail status currentLocation capabilities');

        if (!rescueRequest) {
            return res.status(404).json({
                success: false,
                error: 'Rescue request not found'
            });
        }

        res.status(200).json({
            success: true,
            data: rescueRequest
        });
    } catch (error) {
        console.error('Error fetching rescue request:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch rescue request',
            details: [error.message]
        });
    }
};

// @desc    Cập nhật trạng thái yêu cầu cứu trợ
// @route   PATCH /api/rescue-requests/:id/status
// @access  Public (sẽ thêm auth sau)
const updateRescueRequestStatus = async (req, res) => {
    try {
        const { status, rescueNotes } = req.body;

        const rescueRequest = await RescueRequest.findById(req.params.id);

        if (!rescueRequest) {
            return res.status(404).json({
                success: false,
                error: 'Rescue request not found'
            });
        }

        // Update fields
        rescueRequest.status = status;
        
        if (rescueNotes) {
            rescueRequest.rescueNotes = rescueNotes;
        }

        // Set response time if status changes to ASSIGNED or IN_PROGRESS for the first time
        if ((status === 'ASSIGNED' || status === 'IN_PROGRESS') && !rescueRequest.responseTime) {
            rescueRequest.responseTime = new Date();
        }

        await rescueRequest.save();

        // Populate for response
        await rescueRequest.populate('assignedTeam', 'name type contactPhone');

        res.status(200).json({
            success: true,
            message: 'Rescue request status updated successfully',
            data: rescueRequest
        });
    } catch (error) {
        console.error('Error updating rescue request status:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update rescue request status',
            details: [error.message]
        });
    }
};

// @desc    Assign đội cứu trợ cho yêu cầu
// @route   PATCH /api/rescue-requests/:id/assign
// @access  Public (sẽ thêm auth sau)
const assignRescueTeam = async (req, res) => {
    try {
        const { teamId } = req.body;

        const rescueRequest = await RescueRequest.findById(req.params.id);
        if (!rescueRequest) {
            return res.status(404).json({
                success: false,
                error: 'Rescue request not found'
            });
        }

        const rescueTeam = await RescueTeam.findById(teamId);
        if (!rescueTeam) {
            return res.status(404).json({
                success: false,
                error: 'Rescue team not found'
            });
        }

        // Check if team can handle this request
        if (!rescueTeam.canHandle(rescueRequest)) {
            return res.status(400).json({
                success: false,
                error: 'Team cannot handle this request',
                details: ['Team lacks required capabilities or is outside coverage area']
            });
        }

        // Update rescue request
        rescueRequest.assignedTeam = teamId;
        rescueRequest.status = 'ASSIGNED';
        rescueRequest.responseTime = new Date();
        await rescueRequest.save();

        // Update rescue team
        rescueTeam.assignedRequests.push(rescueRequest._id);
        if (rescueTeam.assignedRequests.length >= rescueTeam.resources.personnel * 2) {
            rescueTeam.status = 'BUSY';
        }
        await rescueTeam.save();

        // Populate for response
        await rescueRequest.populate('assignedTeam', 'name type contactPhone');

        res.status(200).json({
            success: true,
            message: 'Rescue team assigned successfully',
            data: rescueRequest
        });
    } catch (error) {
        console.error('Error assigning rescue team:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to assign rescue team',
            details: [error.message]
        });
    }
};

// @desc    Tìm các đội cứu trợ phù hợp cho yêu cầu
// @route   GET /api/rescue-requests/:id/suitable-teams
// @access  Public
const getSuitableTeams = async (req, res) => {
    try {
        const rescueRequest = await RescueRequest.findById(req.params.id);
        if (!rescueRequest) {
            return res.status(404).json({
                success: false,
                error: 'Rescue request not found'
            });
        }

        const suitableTeams = await RescueTeam.findSuitableTeams(rescueRequest);

        // Calculate distance and availability for each team
        const teamsWithDetails = await Promise.all(
            suitableTeams.map(async (team) => {
                const distance = team.distanceTo(rescueRequest);
                const availability = team.availability;

                return {
                    ...team.toObject(),
                    distance: distance === Infinity ? null : Math.round(distance * 100) / 100, // Round to 2 decimal places
                    availability: Math.round(availability)
                };
            })
        );

        // Sort by priority: availability > rating > distance
        teamsWithDetails.sort((a, b) => {
            if (a.availability !== b.availability) {
                return b.availability - a.availability; // Higher availability first
            }
            if (a.rating !== b.rating) {
                return b.rating - a.rating; // Higher rating first
            }
            if (a.distance !== b.distance) {
                if (a.distance === null) return 1;
                if (b.distance === null) return -1;
                return a.distance - b.distance; // Closer distance first
            }
            return 0;
        });

        res.status(200).json({
            success: true,
            data: teamsWithDetails,
            count: teamsWithDetails.length
        });
    } catch (error) {
        console.error('Error finding suitable teams:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to find suitable teams',
            details: [error.message]
        });
    }
};

// @desc    Lấy thống kê yêu cầu cứu trợ
// @route   GET /api/rescue-requests/stats
// @access  Public
const getRescueRequestStats = async (req, res) => {
    try {
        const stats = await RescueRequest.getStatistics();
        
        // Thống kê theo urgency level
        const urgencyStats = await RescueRequest.aggregate([
            {
                $group: {
                    _id: '$urgencyLevel',
                    count: { $sum: 1 },
                    avgWaitTime: {
                        $avg: {
                            $cond: {
                                if: { $eq: ['$status', 'PENDING'] },
                                then: { $subtract: [new Date(), '$createdAt'] },
                                else: null
                            }
                        }
                    }
                }
            }
        ]);

        // Thống kê theo location
        const locationStats = await RescueRequest.aggregate([
            {
                $group: {
                    _id: '$location.province',
                    count: { $sum: 1 },
                    pendingCount: {
                        $sum: { $cond: [{ $eq: ['$status', 'PENDING'] }, 1, 0] }
                    }
                }
            },
            { $sort: { count: -1 } },
            { $limit: 10 }
        ]);

        res.status(200).json({
            success: true,
            data: {
                general: stats[0] || { total: 0, statusBreakdown: [] },
                urgencyLevel: urgencyStats,
                topProvinces: locationStats
            }
        });
    } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch statistics',
            details: [error.message]
        });
    }
};

module.exports = {
    createRescueRequest,
    getRescueRequests,
    getRescueRequest,
    updateRescueRequestStatus,
    assignRescueTeam,
    getSuitableTeams,
    getRescueRequestStats
};