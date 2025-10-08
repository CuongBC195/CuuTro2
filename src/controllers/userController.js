const User = require('../models/User');
const { generateToken } = require('../middleware/auth');

// @desc    Tạo người dùng mới hoặc gửi OTP
// @route   POST /api/users/register
// @access  Public
const registerUser = async (req, res) => {
    try {
        const { phone, name, role } = req.body;

        // Kiểm tra xem user đã tồn tại chưa
        let user = await User.findByPhone(phone);

        if (user) {
            // User đã tồn tại, gửi OTP để verify
            const otp = user.generateOTP();
            await user.save();

            // TODO: Implement SMS service để gửi OTP
            console.log(`OTP for ${phone}: ${otp}`);

            return res.status(200).json({
                success: true,
                message: 'OTP sent to your phone number',
                data: {
                    phone: user.phone,
                    isExisting: true,
                    otpSent: true
                }
            });
        }

        // Tạo user mới
        user = new User({
            phone,
            name,
            role: role || 'VICTIM'
        });

        // Generate OTP
        const otp = user.generateOTP();
        await user.save();

        // TODO: Implement SMS service để gửi OTP
        console.log(`OTP for ${phone}: ${otp}`);

        res.status(201).json({
            success: true,
            message: 'User created successfully. OTP sent to your phone number',
            data: {
                phone: user.phone,
                name: user.name,
                role: user.role,
                isExisting: false,
                otpSent: true
            }
        });
    } catch (error) {
        console.error('Error registering user:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to register user',
            details: [error.message]
        });
    }
};

// @desc    Verify OTP và activate user
// @route   POST /api/users/verify-otp
// @access  Public
const verifyOTP = async (req, res) => {
    try {
        const { phone, otp } = req.body;

        const user = await User.findByPhone(phone);
        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User not found'
            });
        }

        // Verify OTP
        if (!user.verifyOTP(otp)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid or expired OTP'
            });
        }

        // Activate user
        user.isVerified = true;
        user.clearOTP();
        user.lastLogin = new Date();
        await user.save();

        // Generate JWT token
        const token = generateToken(user._id);

        res.status(200).json({
            success: true,
            message: 'OTP verified successfully',
            data: {
                user: {
                    id: user._id,
                    phone: user.phone,
                    name: user.name,
                    role: user.role,
                    isVerified: user.isVerified,
                    profile: user.profile
                },
                token
            }
        });
    } catch (error) {
        console.error('Error verifying OTP:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to verify OTP',
            details: [error.message]
        });
    }
};

// @desc    Login với phone number (gửi OTP)
// @route   POST /api/users/login
// @access  Public
const loginUser = async (req, res) => {
    try {
        const { phone } = req.body;

        const user = await User.findByPhone(phone);
        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User not found. Please register first.'
            });
        }

        // Generate OTP for login
        const otp = user.generateOTP();
        await user.save();

        // TODO: Implement SMS service
        console.log(`Login OTP for ${phone}: ${otp}`);

        res.status(200).json({
            success: true,
            message: 'OTP sent to your phone number',
            data: {
                phone: user.phone,
                otpSent: true
            }
        });
    } catch (error) {
        console.error('Error logging in user:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to send login OTP',
            details: [error.message]
        });
    }
};

// @desc    Lấy thông tin profile user
// @route   GET /api/users/profile/:phone
// @access  Public
const getUserProfile = async (req, res) => {
    try {
        const { phone } = req.params;

        const user = await User.findByPhone(phone)
            .populate('rescueRequests', 'urgencyLevel status createdAt location.address')
            .populate('rescueTeam', 'name type status');

        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User not found'
            });
        }

        res.status(200).json({
            success: true,
            data: user
        });
    } catch (error) {
        console.error('Error fetching user profile:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch user profile',
            details: [error.message]
        });
    }
};

// @desc    Cập nhật profile user
// @route   PUT /api/users/profile/:phone
// @access  Public (sẽ thêm auth sau)
const updateUserProfile = async (req, res) => {
    try {
        const { phone } = req.params;
        const { name, profile } = req.body;

        const user = await User.findByPhone(phone);
        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User not found'
            });
        }

        // Update fields
        if (name) user.name = name;
        if (profile) {
            user.profile = { ...user.profile, ...profile };
        }

        await user.save();

        res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            data: user
        });
    } catch (error) {
        console.error('Error updating user profile:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to update user profile',
            details: [error.message]
        });
    }
};

// @desc    Resend OTP
// @route   POST /api/users/resend-otp
// @access  Public
const resendOTP = async (req, res) => {
    try {
        const { phone } = req.body;

        const user = await User.findByPhone(phone);
        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User not found'
            });
        }

        // Generate new OTP
        const otp = user.generateOTP();
        await user.save();

        // TODO: Implement SMS service để gửi OTP
        console.log(`New OTP for ${phone}: ${otp}`);

        res.status(200).json({
            success: true,
            message: 'New OTP sent to your phone number',
            data: {
                phone: user.phone,
                otpSent: true
            }
        });
    } catch (error) {
        console.error('Error resending OTP:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to resend OTP',
            details: [error.message]
        });
    }
};

// @desc    Lấy danh sách yêu cầu cứu trợ của user
// @route   GET /api/users/:phone/rescue-requests
// @access  Public (sẽ thêm auth sau)
const getUserRescueRequests = async (req, res) => {
    try {
        const { phone } = req.params;
        const { status, page = 1, limit = 10 } = req.query;

        const user = await User.findByPhone(phone);
        if (!user) {
            return res.status(404).json({
                success: false,
                error: 'User not found'
            });
        }

        // Build filter
        let filter = { contactPhone: phone }; // Tìm theo contactPhone thay vì userId
        if (status) {
            filter.status = status;
        }

        // Pagination
        const pageNumber = parseInt(page);
        const limitNumber = parseInt(limit);
        const skip = (pageNumber - 1) * limitNumber;

        // Get rescue requests
        const RescueRequest = require('../models/RescueRequest');
        const rescueRequests = await RescueRequest
            .find(filter)
            .populate('assignedTeam', 'name type contactPhone status')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNumber);

        const total = await RescueRequest.countDocuments(filter);
        const totalPages = Math.ceil(total / limitNumber);

        res.status(200).json({
            success: true,
            data: rescueRequests,
            pagination: {
                current: pageNumber,
                total: totalPages,
                count: rescueRequests.length,
                totalRecords: total,
                hasNext: pageNumber < totalPages,
                hasPrev: pageNumber > 1
            }
        });
    } catch (error) {
        console.error('Error fetching user rescue requests:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch rescue requests',
            details: [error.message]
        });
    }
};

// @desc    Lấy thống kê users
// @route   GET /api/users/stats
// @access  Public
const getUserStats = async (req, res) => {
    try {
        const stats = await User.aggregate([
            {
                $group: {
                    _id: '$role',
                    count: { $sum: 1 },
                    verified: { $sum: { $cond: ['$isVerified', 1, 0] } },
                    active: { $sum: { $cond: ['$isActive', 1, 0] } }
                }
            }
        ]);

        const totalUsers = await User.countDocuments();
        const verifiedUsers = await User.countDocuments({ isVerified: true });
        const activeUsers = await User.countDocuments({ isActive: true });

        res.status(200).json({
            success: true,
            data: {
                total: totalUsers,
                verified: verifiedUsers,
                active: activeUsers,
                roleBreakdown: stats
            }
        });
    } catch (error) {
        console.error('Error fetching user stats:', error);
        res.status(500).json({
            success: false,
            error: 'Failed to fetch user statistics',
            details: [error.message]
        });
    }
};

module.exports = {
    registerUser,
    verifyOTP,
    loginUser,
    getUserProfile,
    updateUserProfile,
    resendOTP,
    getUserRescueRequests,
    getUserStats
};