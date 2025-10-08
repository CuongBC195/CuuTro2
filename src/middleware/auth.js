const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Generate JWT token
const generateToken = (userId) => {
    return jwt.sign(
        { userId },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );
};

// Verify JWT token middleware
const authenticate = async (req, res, next) => {
    try {
        let token;

        // Get token from header
        const authHeader = req.header('Authorization');
        if (authHeader && authHeader.startsWith('Bearer ')) {
            token = authHeader.substring(7);
        }

        if (!token) {
            return res.status(401).json({
                success: false,
                error: 'Access denied. No token provided.'
            });
        }

        // Verify token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId).select('-otpCode -otpExpires');

        if (!user) {
            return res.status(401).json({
                success: false,
                error: 'Invalid token. User not found.'
            });
        }

        if (!user.isVerified) {
            return res.status(401).json({
                success: false,
                error: 'Account not verified. Please verify your phone number.'
            });
        }

        if (!user.isActive) {
            return res.status(401).json({
                success: false,
                error: 'Account is deactivated.'
            });
        }

        req.user = user;
        next();
    } catch (error) {
        console.error('Authentication error:', error);
        
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                error: 'Invalid token.'
            });
        }
        
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                error: 'Token expired. Please login again.'
            });
        }

        res.status(500).json({
            success: false,
            error: 'Authentication failed.'
        });
    }
};

// Authorization middleware for roles
const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: 'Access denied. Authentication required.'
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                error: `Access denied. Required role: ${roles.join(' or ')}`
            });
        }

        next();
    };
};

// Optional authentication (không bắt buộc đăng nhập)
const optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.header('Authorization');
        if (authHeader && authHeader.startsWith('Bearer ')) {
            const token = authHeader.substring(7);
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const user = await User.findById(decoded.userId).select('-otpCode -otpExpires');
            
            if (user && user.isVerified && user.isActive) {
                req.user = user;
            }
        }
        next();
    } catch (error) {
        // Không báo lỗi, chỉ bỏ qua token không hợp lệ
        next();
    }
};

// Middleware để ẩn thông tin nhạy cảm dựa trên role
const protectSensitiveData = (req, res, next) => {
    // Ghi đè res.json để filter data
    const originalJson = res.json;
    
    res.json = function(data) {
        if (data && data.data) {
            data.data = filterSensitiveData(data.data, req.user);
        }
        return originalJson.call(this, data);
    };
    
    next();
};

// Function để filter dữ liệu nhạy cảm
const filterSensitiveData = (data, user) => {
    if (!data) return data;
    
    // Nếu là RESCUER hoặc ADMIN thì xem được full data
    if (user && (user.role === 'RESCUER' || user.role === 'ADMIN')) {
        return data;
    }
    
    // Filter cho array
    if (Array.isArray(data)) {
        return data.map(item => filterSensitiveData(item, user));
    }
    
    // Filter cho object
    if (typeof data === 'object' && data !== null) {
        const filtered = { ...data };
        
        // Ẩn 3 số cuối của số điện thoại
        if (filtered.contactPhone) {
            filtered.contactPhone = maskPhoneNumber(filtered.contactPhone);
        }
        
        if (filtered.emergencyContact) {
            filtered.emergencyContact = maskPhoneNumber(filtered.emergencyContact);
        }
        
        // Ẩn thông tin nhạy cảm khác
        if (filtered.location && filtered.location.coordinates) {
            // Làm mờ tọa độ chính xác (chỉ hiển thị 3 chữ số thập phân)
            filtered.location.coordinates = [
                Math.round(filtered.location.coordinates[0] * 1000) / 1000,
                Math.round(filtered.location.coordinates[1] * 1000) / 1000
            ];
        }
        
        // Nếu không phải chủ sở hữu hoặc rescuer, ẩn một số thông tin
        if (!user || (user.role !== 'RESCUER' && user.role !== 'ADMIN')) {
            delete filtered.emergencyContact;
            delete filtered.contactPhone; // Hoặc mask nó
            
            // Chỉ hiển thị địa chỉ tổng quát
            if (filtered.location) {
                delete filtered.location.coordinates;
                filtered.location.generalArea = `${filtered.location.ward}, ${filtered.location.district}, ${filtered.location.province}`;
            }
        }
        
        return filtered;
    }
    
    return data;
};

// Function để mask số điện thoại
const maskPhoneNumber = (phone) => {
    if (!phone || phone.length < 7) return phone;
    
    // Ẩn 3 số cuối: 0987654321 -> 0987654***
    return phone.slice(0, -3) + '***';
};

// Middleware kiểm tra ownership (chỉ chủ sở hữu hoặc rescuer mới xem được)
const checkOwnership = (resourceField = 'contactPhone') => {
    return async (req, res, next) => {
        try {
            // RESCUER và ADMIN có thể xem tất cả
            if (req.user && (req.user.role === 'RESCUER' || req.user.role === 'ADMIN')) {
                return next();
            }
            
            // Nếu không có user, chỉ cho phép xem thông tin public
            if (!req.user) {
                return next();
            }
            
            // Kiểm tra ownership dựa trên resource
            const resourceId = req.params.id;
            if (resourceId) {
                // Sẽ kiểm tra trong controller cụ thể
                return next();
            }
            
            next();
        } catch (error) {
            console.error('Ownership check error:', error);
            res.status(500).json({
                success: false,
                error: 'Authorization check failed'
            });
        }
    };
};

module.exports = {
    generateToken,
    authenticate,
    authorize,
    optionalAuth,
    protectSensitiveData,
    filterSensitiveData,
    maskPhoneNumber,
    checkOwnership
};