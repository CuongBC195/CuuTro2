const RescueTeam = require('../models/RescueTeam');
const RescueRequest = require('../models/RescueRequest');

// @desc    Tạo đội cứu trợ mới
// @route   POST /api/teams
// @access  Public (sẽ thêm auth sau)
const createRescueTeam = async (req, res) => {
    try {
        const rescueTeam = await RescueTeam.create(req.body);

        res.status(201).json({
            success: true,
            message: 'Rescue team created successfully',
            data: rescueTeam
        });
    } catch (error) {
        console.error('Error creating rescue team:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to create rescue team',
            details: [error.message]
        });
    }
};

// @desc    Lấy danh sách đội cứu trợ với bộ lọc
// @route   GET /api/teams
// @access  Public
const getRescueTeams = async (req, res) => {
    try {
        const {
            type,
            status,
            isVerified,
            province,
            district,
            capabilities,
            latitude,
            longitude,
            radius,
            page = 1,
            limit = 20,
            sortBy = 'rating',
            sortOrder = 'desc'
        } = req.query;

        // Build filter
        let filter = {};

        if (type) filter.type = type;
        if (status) filter.status = status;
        if (isVerified !== undefined) filter.isVerified = isVerified === 'true';
        if (province) filter['coverage.provinces'] = new RegExp(province, 'i');
        if (district) filter['coverage.districts'] = new RegExp(district, 'i');
        if (capabilities) {
            const capArray = Array.isArray(capabilities) ? capabilities : [capabilities];
            filter.capabilities = { $in: capArray };
        }

        // Geospatial query
        if (latitude && longitude) {
            filter.currentLocation = {
                $near: {
                    $geometry: {
                        type: 'Point',
                        coordinates: [parseFloat(longitude), parseFloat(latitude)]
                    },
                    $maxDistance: (radius || 50) * 1000 // Convert km to meters
                }
            };
        }

        // Pagination
        const pageNumber = parseInt(page);
        const limitNumber = parseInt(limit);
        const skip = (pageNumber - 1) * limitNumber;

        // Sorting
        let sort = {};
        sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

        // Execute query
        const rescueTeams = await RescueTeam
            .find(filter)
            .populate('members.user', 'name phone')
            .sort(sort)
            .skip(skip)
            .limit(limitNumber)
            .lean();

        // Add calculated fields
        const teamsWithCalculations = rescueTeams.map(team => ({
            ...team,
            availability: calculateAvailability(team),
            activeRequestsCount: team.assignedRequests ? team.assignedRequests.length : 0
        }));

        const total = await RescueTeam.countDocuments(filter);
        const totalPages = Math.ceil(total / limitNumber);

        res.status(200).json({
            success: true,
            data: teamsWithCalculations,
            pagination: {
                current: pageNumber,
                total: totalPages,
                count: teamsWithCalculations.length,
                totalRecords: total,
                hasNext: pageNumber < totalPages,
                hasPrev: pageNumber > 1
            }
        });
    } catch (error) {
        console.error('Error fetching rescue teams:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch rescue teams',
            details: [error.message]
        });
    }
};

// Helper function để tính availability
const calculateAvailability = (team) => {
    if (team.status === 'OFFLINE') return 0;
    if (team.status === 'BUSY') return 25;
    
    const maxCapacity = team.resources.personnel * 2;
    const currentLoad = team.assignedRequests ? team.assignedRequests.length : 0;
    
    return Math.max(0, Math.min(100, ((maxCapacity - currentLoad) / maxCapacity) * 100));
};

// @desc    Lấy chi tiết một đội cứu trợ
// @route   GET /api/teams/:id
// @access  Public
const getRescueTeam = async (req, res) => {
    try {
        const rescueTeam = await RescueTeam
            .findById(req.params.id)
            .populate('members.user', 'name phone role')
            .populate('assignedRequests', 'urgencyLevel status location.address createdAt')
            .populate('verifiedBy', 'name phone');

        if (!rescueTeam) {
            return res.status(404).json({
                success: false,
                error: 'Rescue team not found'
            });
        }

        // Add calculated fields
        const teamWithCalculations = {
            ...rescueTeam.toObject(),
            availability: rescueTeam.availability,
            activeRequestsCount: rescueTeam.activeRequestsCount
        };

        res.status(200).json({
            success: true,
            data: teamWithCalculations
        });
    } catch (error) {
        console.error('Error fetching rescue team:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch rescue team',
            details: [error.message]
        });
    }
};

// @desc    Cập nhật thông tin đội cứu trợ
// @route   PUT /api/teams/:id
// @access  Public (sẽ thêm auth sau)
const updateRescueTeam = async (req, res) => {
    try {
        const rescueTeam = await RescueTeam.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        ).populate('members.user', 'name phone');

        if (!rescueTeam) {
            return res.status(404).json({
                success: false,
                error: 'Rescue team not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Rescue team updated successfully',
            data: rescueTeam
        });
    } catch (error) {
        console.error('Error updating rescue team:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update rescue team',
            details: [error.message]
        });
    }
};

// @desc    Cập nhật trạng thái đội cứu trợ
// @route   PATCH /api/teams/:id/status
// @access  Public (sẽ thêm auth sau)
const updateTeamStatus = async (req, res) => {
    try {
        const { status } = req.body;
        
        const rescueTeam = await RescueTeam.findById(req.params.id);
        if (!rescueTeam) {
            return res.status(404).json({
                success: false,
                error: 'Rescue team not found'
            });
        }

        rescueTeam.status = status;
        await rescueTeam.save();

        res.status(200).json({
            success: true,
            message: 'Team status updated successfully',
            data: {
                id: rescueTeam._id,
                status: rescueTeam.status
            }
        });
    } catch (error) {
        console.error('Error updating team status:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update team status',
            details: [error.message]
        });
    }
};

// @desc    Cập nhật vị trí hiện tại của đội
// @route   PATCH /api/teams/:id/location
// @access  Public (sẽ thêm auth sau)
const updateTeamLocation = async (req, res) => {
    try {
        const { coordinates } = req.body;
        
        const rescueTeam = await RescueTeam.findById(req.params.id);
        if (!rescueTeam) {
            return res.status(404).json({
                success: false,
                error: 'Rescue team not found'
            });
        }

        rescueTeam.currentLocation = {
            type: 'Point',
            coordinates: coordinates
        };
        await rescueTeam.save();

        res.status(200).json({
            success: true,
            message: 'Team location updated successfully',
            data: {
                id: rescueTeam._id,
                currentLocation: rescueTeam.currentLocation
            }
        });
    } catch (error) {
        console.error('Error updating team location:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update team location',
            details: [error.message]
        });
    }
};

// @desc    Lấy các yêu cầu được assigned cho đội
// @route   GET /api/teams/:id/requests
// @access  Public (sẽ thêm auth sau)
const getTeamRequests = async (req, res) => {
    try {
        const { status, page = 1, limit = 10 } = req.query;
        
        const rescueTeam = await RescueTeam.findById(req.params.id);
        if (!rescueTeam) {
            return res.status(404).json({
                success: false,
                error: 'Rescue team not found'
            });
        }

        // Build filter
        let filter = { assignedTeam: req.params.id };
        if (status) filter.status = status;

        // Pagination
        const pageNumber = parseInt(page);
        const limitNumber = parseInt(limit);
        const skip = (pageNumber - 1) * limitNumber;

        const requests = await RescueRequest
            .find(filter)
            .sort({ priority: -1, createdAt: -1 })
            .skip(skip)
            .limit(limitNumber)
            .lean();

        const total = await RescueRequest.countDocuments(filter);
        const totalPages = Math.ceil(total / limitNumber);

        res.status(200).json({
            success: true,
            data: requests,
            pagination: {
                current: pageNumber,
                total: totalPages,
                count: requests.length,
                totalRecords: total,
                hasNext: pageNumber < totalPages,
                hasPrev: pageNumber > 1
            }
        });
    } catch (error) {
        console.error('Error fetching team requests:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch team requests',
            details: [error.message]
        });
    }
};

// @desc    Hoàn thành yêu cầu cứu trợ
// @route   PATCH /api/teams/:teamId/requests/:requestId/complete
// @access  Public (sẽ thêm auth sau)
const completeRequest = async (req, res) => {
    try {
        const { teamId, requestId } = req.params;
        const { rating, rescueNotes } = req.body;

        const rescueTeam = await RescueTeam.findById(teamId);
        if (!rescueTeam) {
            return res.status(404).json({
                success: false,
                error: 'Rescue team not found'
            });
        }

        const rescueRequest = await RescueRequest.findById(requestId);
        if (!rescueRequest) {
            return res.status(404).json({
                success: false,
                error: 'Rescue request not found'
            });
        }

        // Update request status
        rescueRequest.status = 'COMPLETED';
        if (rescueNotes) rescueRequest.rescueNotes = rescueNotes;
        await rescueRequest.save();

        // Update team statistics
        rescueTeam.completedRequests += 1;
        rescueTeam.assignedRequests.pull(requestId);

        // Update team rating if provided
        if (rating && rating >= 1 && rating <= 5) {
            rescueTeam.updateRating(rating);
        }

        // Update team status if no longer busy
        if (rescueTeam.assignedRequests.length < rescueTeam.resources.personnel * 2) {
            rescueTeam.status = 'ACTIVE';
        }

        await rescueTeam.save();

        res.status(200).json({
            success: true,
            message: 'Request completed successfully',
            data: {
                request: rescueRequest,
                team: {
                    id: rescueTeam._id,
                    completedRequests: rescueTeam.completedRequests,
                    rating: rescueTeam.rating,
                    status: rescueTeam.status
                }
            }
        });
    } catch (error) {
        console.error('Error completing request:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to complete request',
            details: [error.message]
        });
    }
};

// @desc    Lấy thống kê đội cứu trợ
// @route   GET /api/teams/stats
// @access  Public
const getTeamStats = async (req, res) => {
    try {
        const stats = await RescueTeam.getStatistics();
        
        const totalTeams = await RescueTeam.countDocuments();
        const verifiedTeams = await RescueTeam.countDocuments({ isVerified: true });
        const activeTeams = await RescueTeam.countDocuments({ status: 'ACTIVE' });

        // Thống kê theo capabilities
        const capabilityStats = await RescueTeam.aggregate([
            { $unwind: '$capabilities' },
            {
                $group: {
                    _id: '$capabilities',
                    count: { $sum: 1 }
                }
            },
            { $sort: { count: -1 } }
        ]);

        res.status(200).json({
            success: true,
            data: {
                total: totalTeams,
                verified: verifiedTeams,
                active: activeTeams,
                typeBreakdown: stats,
                capabilities: capabilityStats
            }
        });
    } catch (error) {
        console.error('Error fetching team stats:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch team statistics',
            details: [error.message]
        });
    }
};

module.exports = {
    createRescueTeam,
    getRescueTeams,
    getRescueTeam,
    updateRescueTeam,
    updateTeamStatus,
    updateTeamLocation,
    getTeamRequests,
    completeRequest,
    getTeamStats
};