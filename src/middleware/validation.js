const Joi = require('joi');

// Validation schemas
const rescueRequestSchema = Joi.object({
    location: Joi.object({
        coordinates: Joi.array()
            .items(Joi.number().min(-180).max(180))
            .length(2)
            .required()
            .messages({
                'array.length': 'Coordinates must contain exactly 2 numbers [longitude, latitude]',
                'number.min': 'Invalid coordinates',
                'number.max': 'Invalid coordinates'
            }),
        address: Joi.string()
            .trim()
            .max(200)
            .required()
            .messages({
                'string.empty': 'Address is required',
                'string.max': 'Address cannot exceed 200 characters'
            }),
        province: Joi.string()
            .trim()
            .required()
            .messages({
                'string.empty': 'Province is required'
            }),
        district: Joi.string()
            .trim()
            .required()
            .messages({
                'string.empty': 'District is required'
            }),
        ward: Joi.string()
            .trim()
            .required()
            .messages({
                'string.empty': 'Ward is required'
            })
    }).required(),

    urgencyLevel: Joi.string()
        .valid('CRITICAL', 'HIGH', 'MEDIUM', 'LOW')
        .required()
        .messages({
            'any.only': 'Urgency level must be CRITICAL, HIGH, MEDIUM, or LOW',
            'any.required': 'Urgency level is required'
        }),

    peopleCount: Joi.object({
        adults: Joi.number().min(0).default(0),
        children: Joi.number().min(0).default(0),
        elderly: Joi.number().min(0).default(0),
        disabled: Joi.number().min(0).default(0)
    }).custom((value, helpers) => {
        const total = (value.adults || 0) + (value.children || 0) + (value.elderly || 0) + (value.disabled || 0);
        if (total === 0) {
            return helpers.error('peopleCount.min');
        }
        return value;
    }).messages({
        'peopleCount.min': 'At least one person must be specified'
    }),

    floodLevel: Joi.string()
        .valid('ANKLE', 'KNEE', 'HIP', 'CHEST', 'NECK', 'ABOVE_HEAD')
        .optional(),

    needs: Joi.array()
        .items(Joi.string().valid('EVACUATION', 'MEDICAL', 'FOOD', 'WATER', 'MEDICINE', 'CLOTHES', 'DIAPERS', 'BLANKETS', 'OTHER'))
        .min(1)
        .required()
        .messages({
            'array.min': 'At least one need must be specified',
            'any.only': 'Invalid need type'
        }),

    description: Joi.string()
        .trim()
        .max(500)
        .optional()
        .messages({
            'string.max': 'Description cannot exceed 500 characters'
        }),

    contactPhone: Joi.string()
        .pattern(/^(\+84|0)[1-9][0-9]{8,9}$/)
        .required()
        .messages({
            'string.pattern.base': 'Invalid Vietnamese phone number format',
            'any.required': 'Contact phone is required'
        }),

    emergencyContact: Joi.string()
        .pattern(/^(\+84|0)[1-9][0-9]{8,9}$/)
        .optional()
        .messages({
            'string.pattern.base': 'Invalid emergency contact phone format'
        })
});

const userSchema = Joi.object({
    phone: Joi.string()
        .pattern(/^(\+84|0)[1-9][0-9]{8,9}$/)
        .required()
        .messages({
            'string.pattern.base': 'Invalid Vietnamese phone number format',
            'any.required': 'Phone number is required'
        }),

    name: Joi.string()
        .trim()
        .max(50)
        .optional()
        .messages({
            'string.max': 'Name cannot exceed 50 characters'
        }),

    role: Joi.string()
        .valid('VICTIM', 'RESCUER', 'ADMIN')
        .default('VICTIM'),

    profile: Joi.object({
        address: Joi.string().trim().max(200).optional(),
        emergencyContact: Joi.string()
            .pattern(/^(\+84|0)[1-9][0-9]{8,9}$/)
            .optional(),
        notes: Joi.string().max(300).optional()
    }).optional()
});

const rescueTeamSchema = Joi.object({
    name: Joi.string()
        .trim()
        .max(100)
        .required()
        .messages({
            'string.empty': 'Team name is required',
            'string.max': 'Team name cannot exceed 100 characters'
        }),

    type: Joi.string()
        .valid('GOVERNMENT', 'NGO', 'VOLUNTEER', 'MEDICAL', 'FIREFIGHTER')
        .required()
        .messages({
            'any.only': 'Invalid team type'
        }),

    contactPhone: Joi.string()
        .pattern(/^(\+84|0)[1-9][0-9]{8,9}$/)
        .required()
        .messages({
            'string.pattern.base': 'Invalid Vietnamese phone number format'
        }),

    contactEmail: Joi.string()
        .email()
        .optional()
        .messages({
            'string.email': 'Invalid email format'
        }),

    coverage: Joi.object({
        provinces: Joi.array().items(Joi.string().trim()).min(1).required(),
        districts: Joi.array().items(Joi.string().trim()).optional(),
        radius: Joi.number().min(1).max(500).default(50)
    }).required(),

    capabilities: Joi.array()
        .items(Joi.string().valid('EVACUATION', 'MEDICAL', 'FOOD_DISTRIBUTION', 'WATER_SUPPLY', 'SEARCH_RESCUE', 'LOGISTICS'))
        .min(1)
        .required()
        .messages({
            'array.min': 'At least one capability must be specified'
        }),

    resources: Joi.object({
        vehicles: Joi.number().min(0).default(0),
        boats: Joi.number().min(0).default(0),
        personnel: Joi.number().min(1).required(),
        medicalEquipment: Joi.boolean().default(false)
    }).required(),

    description: Joi.string()
        .trim()
        .max(500)
        .optional(),

    currentLocation: Joi.object({
        coordinates: Joi.array()
            .items(Joi.number().min(-180).max(180))
            .length(2)
            .optional()
    }).optional()
});

const otpSchema = Joi.object({
    phone: Joi.string()
        .pattern(/^(\+84|0)[1-9][0-9]{8,9}$/)
        .required(),
    otp: Joi.string()
        .length(6)
        .pattern(/^[0-9]{6}$/)
        .required()
        .messages({
            'string.length': 'OTP must be 6 digits',
            'string.pattern.base': 'OTP must contain only numbers'
        })
});

// Middleware function để validate request body
const validate = (schema) => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.body, {
            abortEarly: false, // Show all errors
            stripUnknown: true // Remove unknown fields
        });

        if (error) {
            const errors = error.details.map(detail => detail.message);
            return res.status(400).json({
                success: false,
                error: 'Validation Error',
                details: errors
            });
        }

        req.body = value; // Use validated and sanitized data
        next();
    };
};

// Middleware để validate query parameters
const validateQuery = (schema) => {
    return (req, res, next) => {
        const { error, value } = schema.validate(req.query, {
            abortEarly: false,
            stripUnknown: true
        });

        if (error) {
            const errors = error.details.map(detail => detail.message);
            return res.status(400).json({
                success: false,
                error: 'Query Validation Error',
                details: errors
            });
        }

        req.query = value;
        next();
    };
};

// Schema cho query parameters
const rescueRequestQuerySchema = Joi.object({
    status: Joi.string().valid('PENDING', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED').optional(),
    urgencyLevel: Joi.string().valid('CRITICAL', 'HIGH', 'MEDIUM', 'LOW').optional(),
    province: Joi.string().trim().optional(),
    district: Joi.string().trim().optional(),
    needs: Joi.alternatives().try(
        Joi.string(),
        Joi.array().items(Joi.string())
    ).optional(),
    latitude: Joi.number().min(-90).max(90).optional(),
    longitude: Joi.number().min(-180).max(180).optional(),
    radius: Joi.number().min(1).max(100).default(10).optional(),
    limit: Joi.number().min(1).max(100).default(20).optional(),
    page: Joi.number().min(1).default(1).optional(),
    sortBy: Joi.string().valid('createdAt', 'priority', 'urgencyLevel').default('priority').optional(),
    sortOrder: Joi.string().valid('asc', 'desc').default('desc').optional()
});

module.exports = {
    validate,
    validateQuery,
    rescueRequestSchema,
    userSchema,
    rescueTeamSchema,
    otpSchema,
    rescueRequestQuerySchema
};