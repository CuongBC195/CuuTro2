const express = require('express');
const router = express.Router();

const {
    createRescueRequest,
    getRescueRequests,
    getRescueRequest,
    updateRescueRequestStatus,
    assignRescueTeam,
    getSuitableTeams,
    getRescueRequestStats
} = require('../controllers/rescueRequestController');

const { validate, validateQuery, rescueRequestSchema, rescueRequestQuerySchema } = require('../middleware/validation');
const { upload, handleUploadError } = require('../middleware/upload');
const { optionalAuth, authenticate, authorize, protectSensitiveData } = require('../middleware/auth');

/**
 * @swagger
 * tags:
 *   name: Rescue Requests
 *   description: API endpoints for rescue requests management
 */

/**
 * @swagger
 * /api/rescue-requests:
 *   post:
 *     summary: Tạo yêu cầu cứu trợ mới
 *     tags: [Rescue Requests]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               location:
 *                 type: string
 *                 description: JSON string of location object
 *                 example: '{"coordinates":[105.8342,21.0278],"address":"123 Đường ABC","province":"Hà Nội","district":"Ba Đình","ward":"Phúc Xá"}'
 *               urgencyLevel:
 *                 type: string
 *                 enum: [CRITICAL, HIGH, MEDIUM, LOW]
 *                 example: HIGH
 *               peopleCount:
 *                 type: string
 *                 description: JSON string of people count object
 *                 example: '{"adults":2,"children":1,"elderly":0,"disabled":0}'
 *               floodLevel:
 *                 type: string
 *                 enum: [ANKLE, KNEE, HIP, CHEST, NECK, ABOVE_HEAD]
 *                 example: KNEE
 *               needs:
 *                 type: string
 *                 description: JSON array of needs
 *                 example: '["EVACUATION","MEDICAL","FOOD"]'
 *               description:
 *                 type: string
 *                 example: "Cần cứu trợ khẩn cấp, có người già không đi lại được"
 *               contactPhone:
 *                 type: string
 *                 example: "0123456789"
 *               emergencyContact:
 *                 type: string
 *                 example: "0987654321"
 *               images:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: Ảnh tình hình (tối đa 5 ảnh)
 *     responses:
 *       201:
 *         description: Rescue request created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "Rescue request created successfully"
 *                 data:
 *                   $ref: '#/components/schemas/RescueRequest'
 *       400:
 *         description: Validation error
 *       500:
 *         description: Server error
 */

/**
 * @swagger
 * /api/rescue-requests:
 *   get:
 *     summary: Lấy danh sách yêu cầu cứu trợ với bộ lọc
 *     tags: [Rescue Requests]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, ASSIGNED, IN_PROGRESS, COMPLETED, CANCELLED]
 *         description: Lọc theo trạng thái
 *       - in: query
 *         name: urgencyLevel
 *         schema:
 *           type: string
 *           enum: [CRITICAL, HIGH, MEDIUM, LOW]
 *         description: Lọc theo mức độ khẩn cấp
 *       - in: query
 *         name: province
 *         schema:
 *           type: string
 *         description: Lọc theo tỉnh/thành phố
 *       - in: query
 *         name: district
 *         schema:
 *           type: string
 *         description: Lọc theo quận/huyện
 *       - in: query
 *         name: needs
 *         schema:
 *           type: string
 *         description: Lọc theo nhu cầu (có thể nhiều giá trị, cách nhau bằng dấu phẩy)
 *       - in: query
 *         name: latitude
 *         schema:
 *           type: number
 *         description: Vĩ độ để tìm kiếm theo vị trí
 *       - in: query
 *         name: longitude
 *         schema:
 *           type: number
 *         description: Kinh độ để tìm kiếm theo vị trí
 *       - in: query
 *         name: radius
 *         schema:
 *           type: number
 *           default: 10
 *         description: Bán kính tìm kiếm (km)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Số trang
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Số lượng kết quả trên mỗi trang
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdAt, priority, urgencyLevel]
 *           default: priority
 *         description: Sắp xếp theo
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Thứ tự sắp xếp
 *     responses:
 *       200:
 *         description: List of rescue requests
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/RescueRequest'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     current:
 *                       type: integer
 *                     total:
 *                       type: integer
 *                     count:
 *                       type: integer
 *                     totalRecords:
 *                       type: integer
 *                     hasNext:
 *                       type: boolean
 *                     hasPrev:
 *                       type: boolean
 *                     limit:
 *                       type: integer
 */

// Middleware to parse JSON strings in multipart forms
const parseJSONFields = (req, res, next) => {
    try {
        if (req.body.location && typeof req.body.location === 'string') {
            req.body.location = JSON.parse(req.body.location);
        }
        if (req.body.peopleCount && typeof req.body.peopleCount === 'string') {
            req.body.peopleCount = JSON.parse(req.body.peopleCount);
        }
        if (req.body.needs && typeof req.body.needs === 'string') {
            req.body.needs = JSON.parse(req.body.needs);
        }
        next();
    } catch (error) {
        return res.status(400).json({
            success: false,
            error: 'Invalid JSON format in request body',
            details: [error.message]
        });
    }
};

// Routes
router.route('/')
    .post(
        upload.array('images', 5), // Allow up to 5 images
        handleUploadError,
        parseJSONFields,
        validate(rescueRequestSchema),
        createRescueRequest
    )
    .get(
        optionalAuth,
        protectSensitiveData,
        validateQuery(rescueRequestQuerySchema),
        getRescueRequests
    );

/**
 * @swagger
 * /api/rescue-requests/stats:
 *   get:
 *     summary: Lấy thống kê yêu cầu cứu trợ (chỉ RESCUER và ADMIN)
 *     tags: [Rescue Requests]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Statistics data
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     general:
 *                       type: object
 *                     urgencyLevel:
 *                       type: array
 *                     topProvinces:
 *                       type: array
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Access denied
 */
router.get('/stats', authenticate, authorize('RESCUER', 'ADMIN'), getRescueRequestStats);

/**
 * @swagger
 * /api/rescue-requests/{id}:
 *   get:
 *     summary: Lấy chi tiết yêu cầu cứu trợ
 *     tags: [Rescue Requests]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của yêu cầu cứu trợ
 *     responses:
 *       200:
 *         description: Rescue request details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/RescueRequest'
 *       404:
 *         description: Rescue request not found
 */
router.get('/:id', optionalAuth, protectSensitiveData, getRescueRequest);

/**
 * @swagger
 * /api/rescue-requests/{id}/status:
 *   patch:
 *     summary: Cập nhật trạng thái yêu cầu cứu trợ
 *     tags: [Rescue Requests]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của yêu cầu cứu trợ
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [PENDING, ASSIGNED, IN_PROGRESS, COMPLETED, CANCELLED]
 *               rescueNotes:
 *                 type: string
 *                 description: Ghi chú từ đội cứu trợ
 *     responses:
 *       200:
 *         description: Status updated successfully
 *       404:
 *         description: Rescue request not found
 */
router.patch('/:id/status', authenticate, authorize('RESCUER', 'ADMIN'), updateRescueRequestStatus);

/**
 * @swagger
 * /api/rescue-requests/{id}/assign:
 *   patch:
 *     summary: Assign đội cứu trợ cho yêu cầu
 *     tags: [Rescue Requests]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của yêu cầu cứu trợ
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - teamId
 *             properties:
 *               teamId:
 *                 type: string
 *                 description: ID của đội cứu trợ
 *     responses:
 *       200:
 *         description: Team assigned successfully
 *       404:
 *         description: Rescue request or team not found
 *       400:
 *         description: Team cannot handle this request
 */
router.patch('/:id/assign', authenticate, authorize('RESCUER', 'ADMIN'), assignRescueTeam);

/**
 * @swagger
 * /api/rescue-requests/{id}/suitable-teams:
 *   get:
 *     summary: Tìm các đội cứu trợ phù hợp
 *     tags: [Rescue Requests]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của yêu cầu cứu trợ
 *     responses:
 *       200:
 *         description: List of suitable teams
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     allOf:
 *                       - $ref: '#/components/schemas/RescueTeam'
 *                       - type: object
 *                         properties:
 *                           distance:
 *                             type: number
 *                             description: Khoảng cách (km)
 *                           availability:
 *                             type: number
 *                             description: Tỷ lệ khả dụng (%)
 *                 count:
 *                   type: integer
 *       404:
 *         description: Rescue request not found
 */
router.get('/:id/suitable-teams', authenticate, authorize('RESCUER', 'ADMIN'), getSuitableTeams);

module.exports = router;