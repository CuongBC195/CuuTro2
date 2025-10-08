const express = require('express');
const router = express.Router();

const {
    createRescueTeam,
    getRescueTeams,
    getRescueTeam,
    updateRescueTeam,
    updateTeamStatus,
    updateTeamLocation,
    getTeamRequests,
    completeRequest,
    getTeamStats
} = require('../controllers/teamController');

const { validate, rescueTeamSchema } = require('../middleware/validation');
const { authenticate, authorize, optionalAuth } = require('../middleware/auth');

/**
 * @swagger
 * tags:
 *   name: Rescue Teams
 *   description: Rescue team management
 */

/**
 * @swagger
 * /api/teams:
 *   post:
 *     summary: Tạo đội cứu trợ mới
 *     tags: [Rescue Teams]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - type
 *               - contactPhone
 *               - coverage
 *               - capabilities
 *               - resources
 *             properties:
 *               name:
 *                 type: string
 *                 maxLength: 100
 *                 example: "Đội Cứu Hộ Hà Nội"
 *               type:
 *                 type: string
 *                 enum: [GOVERNMENT, NGO, VOLUNTEER, MEDICAL, FIREFIGHTER]
 *                 example: "VOLUNTEER"
 *               contactPhone:
 *                 type: string
 *                 pattern: '^(\+84|0)[1-9][0-9]{8,9}$'
 *                 example: "0123456789"
 *               contactEmail:
 *                 type: string
 *                 format: email
 *                 example: "contact@rescue-team.com"
 *               coverage:
 *                 type: object
 *                 properties:
 *                   provinces:
 *                     type: array
 *                     items:
 *                       type: string
 *                     example: ["Hà Nội", "Hưng Yên"]
 *                   districts:
 *                     type: array
 *                     items:
 *                       type: string
 *                     example: ["Ba Đình", "Hoàn Kiếm"]
 *                   radius:
 *                     type: number
 *                     minimum: 1
 *                     maximum: 500
 *                     default: 50
 *               capabilities:
 *                 type: array
 *                 items:
 *                   type: string
 *                   enum: [EVACUATION, MEDICAL, FOOD_DISTRIBUTION, WATER_SUPPLY, SEARCH_RESCUE, LOGISTICS]
 *                 example: ["EVACUATION", "MEDICAL"]
 *               resources:
 *                 type: object
 *                 properties:
 *                   vehicles:
 *                     type: number
 *                     minimum: 0
 *                     default: 0
 *                   boats:
 *                     type: number
 *                     minimum: 0
 *                     default: 0
 *                   personnel:
 *                     type: number
 *                     minimum: 1
 *                     example: 10
 *                   medicalEquipment:
 *                     type: boolean
 *                     default: false
 *               description:
 *                 type: string
 *                 maxLength: 500
 *                 example: "Đội cứu hộ tình nguyện với 10 năm kinh nghiệm"
 *               currentLocation:
 *                 type: object
 *                 properties:
 *                   coordinates:
 *                     type: array
 *                     items:
 *                       type: number
 *                     example: [105.8342, 21.0278]
 *     responses:
 *       201:
 *         description: Rescue team created successfully
 *       400:
 *         description: Validation error
 *       500:
 *         description: Server error
 *   get:
 *     summary: Lấy danh sách đội cứu trợ với bộ lọc
 *     tags: [Rescue Teams]
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [GOVERNMENT, NGO, VOLUNTEER, MEDICAL, FIREFIGHTER]
 *         description: Lọc theo loại đội
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [ACTIVE, BUSY, OFFLINE]
 *         description: Lọc theo trạng thái
 *       - in: query
 *         name: isVerified
 *         schema:
 *           type: boolean
 *         description: Lọc theo trạng thái xác thực
 *       - in: query
 *         name: province
 *         schema:
 *           type: string
 *         description: Lọc theo tỉnh hoạt động
 *       - in: query
 *         name: district
 *         schema:
 *           type: string
 *         description: Lọc theo quận/huyện
 *       - in: query
 *         name: capabilities
 *         schema:
 *           type: string
 *         description: Lọc theo khả năng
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
 *           default: 50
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
 *           enum: [rating, completedRequests, createdAt]
 *           default: rating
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
 *         description: List of rescue teams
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
 *                           availability:
 *                             type: number
 *                             description: Tỷ lệ khả dụng (%)
 *                           activeRequestsCount:
 *                             type: number
 *                             description: Số yêu cầu đang xử lý
 *                 pagination:
 *                   type: object
 */

router.route('/')
    .post(authenticate, authorize('RESCUER', 'ADMIN'), validate(rescueTeamSchema), createRescueTeam)
    .get(optionalAuth, getRescueTeams);

/**
 * @swagger
 * /api/teams/stats:
 *   get:
 *     summary: Lấy thống kê đội cứu trợ (chỉ RESCUER và ADMIN)
 *     tags: [Rescue Teams]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Team statistics
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Access denied
 */
router.get('/stats', authenticate, authorize('RESCUER', 'ADMIN'), getTeamStats);

/**
 * @swagger
 * /api/teams/{id}:
 *   get:
 *     summary: Lấy chi tiết đội cứu trợ
 *     tags: [Rescue Teams]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của đội cứu trợ
 *     responses:
 *       200:
 *         description: Rescue team details
 *       404:
 *         description: Rescue team not found
 *   put:
 *     summary: Cập nhật thông tin đội cứu trợ
 *     tags: [Rescue Teams]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của đội cứu trợ
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RescueTeam'
 *     responses:
 *       200:
 *         description: Team updated successfully
 *       404:
 *         description: Rescue team not found
 */
router.route('/:id')
    .get(authenticate, authorize('RESCUER', 'ADMIN'), getRescueTeam)
    .put(authenticate, authorize('RESCUER', 'ADMIN'), updateRescueTeam);

/**
 * @swagger
 * /api/teams/{id}/status:
 *   patch:
 *     summary: Cập nhật trạng thái đội cứu trợ
 *     tags: [Rescue Teams]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của đội cứu trợ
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
 *                 enum: [ACTIVE, BUSY, OFFLINE]
 *     responses:
 *       200:
 *         description: Status updated successfully
 *       404:
 *         description: Rescue team not found
 */
router.patch('/:id/status', authenticate, authorize('RESCUER', 'ADMIN'), updateTeamStatus);

/**
 * @swagger
 * /api/teams/{id}/location:
 *   patch:
 *     summary: Cập nhật vị trí hiện tại của đội
 *     tags: [Rescue Teams]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của đội cứu trợ
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - coordinates
 *             properties:
 *               coordinates:
 *                 type: array
 *                 items:
 *                   type: number
 *                 example: [105.8342, 21.0278]
 *                 description: "[longitude, latitude]"
 *     responses:
 *       200:
 *         description: Location updated successfully
 *       404:
 *         description: Rescue team not found
 */
router.patch('/:id/location', authenticate, authorize('RESCUER', 'ADMIN'), updateTeamLocation);

/**
 * @swagger
 * /api/teams/{id}/requests:
 *   get:
 *     summary: Lấy các yêu cầu được assigned cho đội
 *     tags: [Rescue Teams]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của đội cứu trợ
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [PENDING, ASSIGNED, IN_PROGRESS, COMPLETED, CANCELLED]
 *         description: Lọc theo trạng thái
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: List of assigned requests
 *       404:
 *         description: Rescue team not found
 */
router.get('/:id/requests', authenticate, authorize('RESCUER', 'ADMIN'), getTeamRequests);

/**
 * @swagger
 * /api/teams/{teamId}/requests/{requestId}/complete:
 *   patch:
 *     summary: Hoàn thành yêu cầu cứu trợ
 *     tags: [Rescue Teams]
 *     parameters:
 *       - in: path
 *         name: teamId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của đội cứu trợ
 *       - in: path
 *         name: requestId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của yêu cầu cứu trợ
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               rating:
 *                 type: number
 *                 minimum: 1
 *                 maximum: 5
 *                 description: Đánh giá từ người được cứu trợ
 *               rescueNotes:
 *                 type: string
 *                 maxLength: 500
 *                 description: Ghi chú về quá trình cứu trợ
 *     responses:
 *       200:
 *         description: Request completed successfully
 *       404:
 *         description: Team or request not found
 */
router.patch('/:teamId/requests/:requestId/complete', authenticate, authorize('RESCUER', 'ADMIN'), completeRequest);

module.exports = router;