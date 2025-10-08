const express = require('express');
const router = express.Router();

const {
    registerUser,
    verifyOTP,
    loginUser,
    getUserProfile,
    updateUserProfile,
    resendOTP,
    getUserRescueRequests,
    getUserStats
} = require('../controllers/userController');

const { validate, userSchema, otpSchema } = require('../middleware/validation');
const { authenticate, authorize, optionalAuth } = require('../middleware/auth');

/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User management and authentication
 */

/**
 * @swagger
 * /api/users/login:
 *   post:
 *     summary: Đăng nhập bằng số điện thoại (gửi OTP)
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phone
 *             properties:
 *               phone:
 *                 type: string
 *                 pattern: '^(\+84|0)[1-9][0-9]{8,9}$'
 *                 example: "0123456789"
 *     responses:
 *       200:
 *         description: OTP sent successfully
 *       404:
 *         description: User not found
 */
router.post('/login', loginUser);

/**
 * @swagger
 * /api/users/register:
 *   post:
 *     summary: Đăng ký người dùng mới hoặc gửi OTP cho user đã tồn tại
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phone
 *             properties:
 *               phone:
 *                 type: string
 *                 pattern: '^(\+84|0)[1-9][0-9]{8,9}$'
 *                 example: "0123456789"
 *               name:
 *                 type: string
 *                 maxLength: 50
 *                 example: "Nguyễn Văn A"
 *               role:
 *                 type: string
 *                 enum: [VICTIM, RESCUER, ADMIN]
 *                 default: VICTIM
 *                 example: "VICTIM"
 *     responses:
 *       201:
 *         description: User created successfully
 *       200:
 *         description: OTP sent to existing user
 *       400:
 *         description: Validation error
 *       500:
 *         description: Server error
 */
router.post('/register', validate(userSchema), registerUser);

/**
 * @swagger
 * /api/users/verify-otp:
 *   post:
 *     summary: Xác thực OTP
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phone
 *               - otp
 *             properties:
 *               phone:
 *                 type: string
 *                 example: "0123456789"
 *               otp:
 *                 type: string
 *                 pattern: '^[0-9]{6}$'
 *                 example: "123456"
 *     responses:
 *       200:
 *         description: OTP verified successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     user:
 *                       $ref: '#/components/schemas/User'
 *                     token:
 *                       type: string
 *       400:
 *         description: Invalid or expired OTP
 *       404:
 *         description: User not found
 */
router.post('/verify-otp', validate(otpSchema), verifyOTP);

/**
 * @swagger
 * /api/users/resend-otp:
 *   post:
 *     summary: Gửi lại OTP
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - phone
 *             properties:
 *               phone:
 *                 type: string
 *                 example: "0123456789"
 *     responses:
 *       200:
 *         description: New OTP sent successfully
 *       404:
 *         description: User not found
 */
router.post('/resend-otp', resendOTP);

/**
 * @swagger
 * /api/users/stats:
 *   get:
 *     summary: Lấy thống kê người dùng (chỉ ADMIN)
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User statistics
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
 *                     total:
 *                       type: integer
 *                     verified:
 *                       type: integer
 *                     active:
 *                       type: integer
 *                     roleBreakdown:
 *                       type: array
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Access denied
 */
router.get('/stats', authenticate, authorize('ADMIN'), getUserStats);

/**
 * @swagger
 * /api/users/profile/{phone}:
 *   get:
 *     summary: Lấy thông tin profile người dùng
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: phone
 *         required: true
 *         schema:
 *           type: string
 *         description: Số điện thoại người dùng
 *     responses:
 *       200:
 *         description: User profile
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/User'
 *       404:
 *         description: User not found
 *   put:
 *     summary: Cập nhật profile người dùng
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: phone
 *         required: true
 *         schema:
 *           type: string
 *         description: Số điện thoại người dùng
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 maxLength: 50
 *               profile:
 *                 type: object
 *                 properties:
 *                   address:
 *                     type: string
 *                     maxLength: 200
 *                   emergencyContact:
 *                     type: string
 *                     pattern: '^(\+84|0)[1-9][0-9]{8,9}$'
 *                   notes:
 *                     type: string
 *                     maxLength: 300
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *       404:
 *         description: User not found
 */
router.route('/profile/:phone')
    .get(optionalAuth, getUserProfile)
    .put(authenticate, updateUserProfile);

/**
 * @swagger
 * /api/users/{phone}/rescue-requests:
 *   get:
 *     summary: Lấy danh sách yêu cầu cứu trợ của người dùng
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: phone
 *         required: true
 *         schema:
 *           type: string
 *         description: Số điện thoại người dùng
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
 *         description: Số trang
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Số lượng kết quả trên mỗi trang
 *     responses:
 *       200:
 *         description: List of user's rescue requests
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
 *       404:
 *         description: User not found
 */
router.get('/:phone/rescue-requests', authenticate, getUserRescueRequests);

module.exports = router;