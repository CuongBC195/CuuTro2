const mongoose = require('mongoose');

/**
 * @swagger
 * components:
 *   schemas:
 *     RescueRequest:
 *       type: object
 *       required:
 *         - location
 *         - urgencyLevel
 *         - peopleCount
 *         - contactPhone
 *         - needs
 *       properties:
 *         id:
 *           type: string
 *           description: Auto-generated ID
 *         location:
 *           type: object
 *           properties:
 *             coordinates:
 *               type: array
 *               items:
 *                 type: number
 *               description: "[longitude, latitude]"
 *             address:
 *               type: string
 *               description: Địa chỉ chi tiết
 *             province:
 *               type: string
 *               description: Tỉnh/Thành phố
 *             district:
 *               type: string
 *               description: Quận/Huyện
 *             ward:
 *               type: string
 *               description: Phường/Xã
 *         urgencyLevel:
 *           type: string
 *           enum: [CRITICAL, HIGH, MEDIUM, LOW]
 *           description: Mức độ khẩn cấp
 *         peopleCount:
 *           type: object
 *           properties:
 *             adults:
 *               type: number
 *               minimum: 0
 *             children:
 *               type: number
 *               minimum: 0
 *             elderly:
 *               type: number
 *               minimum: 0
 *             disabled:
 *               type: number
 *               minimum: 0
 *         floodLevel:
 *           type: string
 *           enum: [ANKLE, KNEE, HIP, CHEST, NECK, ABOVE_HEAD]
 *           description: Mức độ ngập nước
 *         needs:
 *           type: array
 *           items:
 *             type: string
 *             enum: [EVACUATION, MEDICAL, FOOD, WATER, MEDICINE, CLOTHES, DIAPERS, BLANKETS, OTHER]
 *         description:
 *           type: string
 *           maxLength: 500
 *         contactPhone:
 *           type: string
 *           description: Số điện thoại liên hệ chính
 *         emergencyContact:
 *           type: string
 *           description: Số điện thoại dự phòng
 *         images:
 *           type: array
 *           items:
 *             type: string
 *           description: URLs của ảnh tình hình
 *         status:
 *           type: string
 *           enum: [PENDING, ASSIGNED, IN_PROGRESS, COMPLETED, CANCELLED]
 *           default: PENDING
 *         assignedTeam:
 *           type: string
 *           description: ID của đội cứu trợ được phân công
 *         priority:
 *           type: number
 *           minimum: 1
 *           maximum: 10
 *           description: Độ ưu tiên (tự động tính dựa trên urgencyLevel và thời gian)
 *         createdAt:
 *           type: string
 *           format: date-time
 *         updatedAt:
 *           type: string
 *           format: date-time
 */

const rescueRequestSchema = new mongoose.Schema({
    // Thông tin vị trí (GeoJSON format để hỗ trợ MongoDB spatial queries)
    location: {
        type: {
            type: String,
            enum: ['Point'],
            default: 'Point'
        },
        coordinates: {
            type: [Number], // [longitude, latitude]
            required: [true, 'Coordinates are required'],
            validate: {
                validator: function(coordinates) {
                    return coordinates.length === 2 && 
                           coordinates[0] >= -180 && coordinates[0] <= 180 && // longitude
                           coordinates[1] >= -90 && coordinates[1] <= 90;     // latitude
                },
                message: 'Invalid coordinates format'
            }
        },
        address: {
            type: String,
            required: [true, 'Address is required'],
            trim: true,
            maxlength: [200, 'Address cannot exceed 200 characters']
        },
        province: {
            type: String,
            required: [true, 'Province is required'],
            trim: true
        },
        district: {
            type: String,
            required: [true, 'District is required'],
            trim: true
        },
        ward: {
            type: String,
            required: [true, 'Ward is required'],
            trim: true
        }
    },

    // Mức độ khẩn cấp
    urgencyLevel: {
        type: String,
        enum: {
            values: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'],
            message: 'Urgency level must be CRITICAL, HIGH, MEDIUM, or LOW'
        },
        required: [true, 'Urgency level is required']
    },

    // Số lượng người cần cứu trợ
    peopleCount: {
        adults: {
            type: Number,
            min: [0, 'Adults count cannot be negative'],
            default: 0
        },
        children: {
            type: Number,
            min: [0, 'Children count cannot be negative'],
            default: 0
        },
        elderly: {
            type: Number,
            min: [0, 'Elderly count cannot be negative'],
            default: 0
        },
        disabled: {
            type: Number,
            min: [0, 'Disabled count cannot be negative'],
            default: 0
        }
    },

    // Mức độ ngập nước
    floodLevel: {
        type: String,
        enum: {
            values: ['ANKLE', 'KNEE', 'HIP', 'CHEST', 'NECK', 'ABOVE_HEAD'],
            message: 'Invalid flood level'
        }
    },

    // Nhu cầu cứu trợ
    needs: [{
        type: String,
        enum: {
            values: ['EVACUATION', 'MEDICAL', 'FOOD', 'WATER', 'MEDICINE', 'CLOTHES', 'DIAPERS', 'BLANKETS', 'OTHER'],
            message: 'Invalid need type'
        }
    }],

    // Mô tả chi tiết
    description: {
        type: String,
        trim: true,
        maxlength: [500, 'Description cannot exceed 500 characters']
    },

    // Thông tin liên hệ
    contactPhone: {
        type: String,
        required: [true, 'Contact phone is required'],
        validate: {
            validator: function(phone) {
                // Validate Vietnamese phone number format
                return /^(\+84|0)[1-9][0-9]{8,9}$/.test(phone);
            },
            message: 'Invalid Vietnamese phone number format'
        }
    },

    emergencyContact: {
        type: String,
        validate: {
            validator: function(phone) {
                if (!phone) return true; // Optional field
                return /^(\+84|0)[1-9][0-9]{8,9}$/.test(phone);
            },
            message: 'Invalid emergency contact phone format'
        }
    },

    // Ảnh tình hình
    images: [{
        type: String, // URL to uploaded image
        validate: {
            validator: function(url) {
                return /\.(jpg|jpeg|png|gif)$/i.test(url);
            },
            message: 'Invalid image format'
        }
    }],

    // Trạng thái yêu cầu
    status: {
        type: String,
        enum: {
            values: ['PENDING', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
            message: 'Invalid status'
        },
        default: 'PENDING'
    },

    // Đội cứu trợ được phân công
    assignedTeam: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'RescueTeam'
    },

    // Độ ưu tiên (tự động tính)
    priority: {
        type: Number,
        min: 1,
        max: 10,
        default: 5
    },

    // Thời gian phản hồi yêu cầu từ đội cứu trợ
    responseTime: {
        type: Date
    },

    // Ghi chú từ đội cứu trợ
    rescueNotes: {
        type: String,
        maxlength: [500, 'Rescue notes cannot exceed 500 characters']
    }

}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Tạo index cho tìm kiếm địa lý
rescueRequestSchema.index({ location: '2dsphere' });

// Index cho tìm kiếm và sắp xếp
rescueRequestSchema.index({ status: 1, priority: -1, createdAt: -1 });
rescueRequestSchema.index({ urgencyLevel: 1, createdAt: -1 });
rescueRequestSchema.index({ 'location.province': 1, 'location.district': 1 });

// Virtual để tính tổng số người
rescueRequestSchema.virtual('totalPeople').get(function() {
    return (this.peopleCount.adults || 0) + 
           (this.peopleCount.children || 0) + 
           (this.peopleCount.elderly || 0) + 
           (this.peopleCount.disabled || 0);
});

// Virtual để tính thời gian chờ
rescueRequestSchema.virtual('waitingTime').get(function() {
    if (this.status === 'PENDING') {
        return Date.now() - this.createdAt.getTime();
    }
    return null;
});

// Middleware để tự động tính priority
rescueRequestSchema.pre('save', function(next) {
    if (this.isNew || this.isModified('urgencyLevel')) {
        // Tính priority dựa trên urgencyLevel và thời gian
        const urgencyScores = {
            'CRITICAL': 10,
            'HIGH': 7,
            'MEDIUM': 5,
            'LOW': 3
        };
        
        let priority = urgencyScores[this.urgencyLevel] || 5;
        
        // Tăng priority nếu có người già hoặc trẻ em
        if (this.peopleCount.elderly > 0 || this.peopleCount.children > 0 || this.peopleCount.disabled > 0) {
            priority = Math.min(10, priority + 1);
        }
        
        // Tăng priority nếu cần di tản
        if (this.needs.includes('EVACUATION')) {
            priority = Math.min(10, priority + 1);
        }
        
        this.priority = priority;
    }
    next();
});

// Static method để tìm kiếm theo vị trí
rescueRequestSchema.statics.findNearby = function(longitude, latitude, maxDistance = 10000) {
    return this.find({
        location: {
            $near: {
                $geometry: {
                    type: 'Point',
                    coordinates: [longitude, latitude]
                },
                $maxDistance: maxDistance // meters
            }
        }
    });
};

// Static method để lấy thống kê
rescueRequestSchema.statics.getStatistics = function() {
    return this.aggregate([
        {
            $group: {
                _id: '$status',
                count: { $sum: 1 },
                avgPriority: { $avg: '$priority' }
            }
        },
        {
            $group: {
                _id: null,
                total: { $sum: '$count' },
                statusBreakdown: {
                    $push: {
                        status: '$_id',
                        count: '$count',
                        avgPriority: '$avgPriority'
                    }
                }
            }
        }
    ]);
};

module.exports = mongoose.model('RescueRequest', rescueRequestSchema);