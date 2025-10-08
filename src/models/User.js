const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * @swagger
 * components:
 *   schemas:
 *     User:
 *       type: object
 *       required:
 *         - phone
 *         - role
 *       properties:
 *         id:
 *           type: string
 *           description: Auto-generated ID
 *         phone:
 *           type: string
 *           description: Số điện thoại (dùng làm username)
 *         name:
 *           type: string
 *           description: Tên người dùng
 *         role:
 *           type: string
 *           enum: [VICTIM, RESCUER, ADMIN]
 *           description: Vai trò người dùng
 *         isVerified:
 *           type: boolean
 *           description: Đã xác thực số điện thoại
 *         profile:
 *           type: object
 *           properties:
 *             address:
 *               type: string
 *             emergencyContact:
 *               type: string
 *             notes:
 *               type: string
 *         createdAt:
 *           type: string
 *           format: date-time
 *         lastLogin:
 *           type: string
 *           format: date-time
 */

const userSchema = new mongoose.Schema({
    // Số điện thoại (dùng làm username)
    phone: {
        type: String,
        required: [true, 'Phone number is required'],
        unique: true,
        validate: {
            validator: function(phone) {
                return /^(\+84|0)[1-9][0-9]{8,9}$/.test(phone);
            },
            message: 'Invalid Vietnamese phone number format'
        }
    },

    // Tên người dùng
    name: {
        type: String,
        trim: true,
        maxlength: [50, 'Name cannot exceed 50 characters']
    },

    // Vai trò
    role: {
        type: String,
        enum: {
            values: ['VICTIM', 'RESCUER', 'ADMIN'],
            message: 'Role must be VICTIM, RESCUER, or ADMIN'
        },
        required: [true, 'Role is required'],
        default: 'VICTIM'
    },

    // Trạng thái xác thực
    isVerified: {
        type: Boolean,
        default: false
    },

    // Mã OTP (cho xác thực SMS)
    otpCode: {
        type: String
    },

    otpExpires: {
        type: Date
    },

    // Thông tin cá nhân
    profile: {
        address: {
            type: String,
            trim: true,
            maxlength: [200, 'Address cannot exceed 200 characters']
        },
        emergencyContact: {
            type: String,
            validate: {
                validator: function(phone) {
                    if (!phone) return true;
                    return /^(\+84|0)[1-9][0-9]{8,9}$/.test(phone);
                },
                message: 'Invalid emergency contact phone format'
            }
        },
        notes: {
            type: String,
            maxlength: [300, 'Notes cannot exceed 300 characters']
        }
    },

    // Thời gian đăng nhập cuối
    lastLogin: {
        type: Date,
        default: Date.now
    },

    // Trạng thái hoạt động
    isActive: {
        type: Boolean,
        default: true
    },

    // Danh sách yêu cầu cứu trợ đã tạo (cho VICTIM)
    rescueRequests: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'RescueRequest'
    }],

    // Đội cứu trợ (nếu là RESCUER)
    rescueTeam: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'RescueTeam'
    }

}, {
    timestamps: true,
    toJSON: { 
        virtuals: true,
        transform: function(doc, ret) {
            delete ret.otpCode;
            delete ret.otpExpires;
            return ret;
        }
    },
    toObject: { virtuals: true }
});

// Indexes
userSchema.index({ role: 1, isActive: 1 });

// Virtual để đếm số yêu cầu cứu trợ
userSchema.virtual('rescueRequestCount', {
    ref: 'RescueRequest',
    localField: '_id',
    foreignField: 'userId',
    count: true
});

// Method để tạo OTP
userSchema.methods.generateOTP = function() {
    const otp = Math.floor(100000 + Math.random() * 900000).toString(); // 6 digit OTP
    this.otpCode = otp;
    this.otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    return otp;
};

// Method để verify OTP
userSchema.methods.verifyOTP = function(otp) {
    if (!this.otpCode || !this.otpExpires) {
        return false;
    }
    
    if (Date.now() > this.otpExpires.getTime()) {
        return false;
    }
    
    return this.otpCode === otp;
};

// Method để clear OTP
userSchema.methods.clearOTP = function() {
    this.otpCode = undefined;
    this.otpExpires = undefined;
};

// Static method để tìm user theo phone
userSchema.statics.findByPhone = function(phone) {
    return this.findOne({ phone: phone });
};

// Middleware để cập nhật lastLogin
userSchema.pre('save', function(next) {
    if (this.isModified('lastLogin')) {
        this.lastLogin = new Date();
    }
    next();
});

module.exports = mongoose.model('User', userSchema);