<?php
/**
 * MOD Zone - JSON REST API Backend (PHP 8+ & MySQL PDO)
 * Connects the HTML/CSS/JS frontend to mod_zone.
 */

ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/config/db.php';

try {
    $pdo = getDB();
    ensureDemoDataSeeded($pdo);
    ensureCategorySchema($pdo);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode([
        'ok'      => false,
        'message' => 'Database connection error: ' . $e->getMessage(),
    ]);
    exit;
}

$action = $_GET['action'] ?? $_POST['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'];

// Read JSON body if Content-Type is application/json
$jsonInput = [];
$contentType = $_SERVER['CONTENT_TYPE'] ?? '';
if (stripos($contentType, 'application/json') !== false) {
    $raw = file_get_contents('php://input');
    $decoded = json_decode($raw, true);
    if (is_array($decoded)) {
        $jsonInput = $decoded;
    }
}
$input = !empty($jsonInput) ? $jsonInput : $_POST;

// ============================================================================
// Route Dispatcher
// ============================================================================
try {
    switch ($action) {
        case 'bootstrap':
            handleBootstrap($pdo);
            break;

        case 'check_slots':
            handleCheckSlots($pdo);
            break;

        case 'track':
            handleTrack($pdo);
            break;

        case 'create_booking':
            requireMethod('POST');
            requireLogin();
            handleCreateBooking($pdo, $input);
            break;

        case 'login':
            requireMethod('POST');
            handleLogin($pdo, $input);
            break;

        case 'register':
            requireMethod('POST');
            handleRegister($pdo, $input);
            break;

        case 'logout':
            requireMethod('POST');
            unset($_SESSION['user']);
            jsonOut(['ok' => true]);
            break;

        case 'create_order':
            requireMethod('POST');
            requireLogin();
            handleCreateOrder($pdo, $input);
            break;

        case 'admin_booking_status':
            requirePermission('bookings');
            handleAdminBookingStatus($pdo, $input);
            break;

        case 'admin_delete_booking':
            requirePermission('bookings.delete');
            handleAdminDeleteBooking($pdo, $input);
            break;

        case 'admin_save_product':
            requirePermission('products');
            handleAdminSaveProduct($pdo, $input);
            break;

        case 'admin_delete_product':
            requirePermission('products');
            handleAdminDeleteProduct($pdo, $input);
            break;

        case 'admin_save_category':
            requirePermission('categories');
            handleAdminSaveCategory($pdo, $input);
            break;

        case 'admin_delete_category':
            requirePermission('categories');
            handleAdminDeleteCategory($pdo, $input);
            break;

        case 'admin_save_subcategory':
            requirePermission('subcategories');
            handleAdminSaveSubCategory($pdo, $input);
            break;

        case 'admin_delete_subcategory':
            requirePermission('subcategories');
            handleAdminDeleteSubCategory($pdo, $input);
            break;

        case 'admin_save_service':
            requirePermission('services');
            handleAdminSaveService($pdo, $input);
            break;

        case 'admin_delete_service':
            requirePermission('services');
            handleAdminDeleteService($pdo, $input);
            break;

        case 'admin_order_status':
            requirePermission('orders');
            handleAdminOrderStatus($pdo, $input);
            break;

        case 'admin_save_gallery':
            requirePermission('gallery');
            handleAdminSaveGallery($pdo, $input);
            break;

        case 'admin_delete_gallery':
            requirePermission('gallery');
            handleAdminDeleteGallery($pdo, $input);
            break;

        case 'admin_set_user_role':
            requireMethod('POST');
            requirePermission('users');
            handleAdminSetUserRole($pdo, $input);
            break;

        case 'admin_reset_demo':
            requirePermission('demo.reset');
            resetDemoData($pdo);
            jsonOut(['ok' => true, 'message' => 'Demo data reset.']);
            break;

        default:
            jsonOut(['ok' => false, 'message' => 'Unknown API action.'], 400);
    }
} catch (Throwable $e) {
    jsonOut(['ok' => false, 'message' => $e->getMessage()], 500);
}

// ============================================================================
// Helper Functions
// ============================================================================
function jsonOut(array $payload, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($payload);
    exit;
}

function requireMethod(string $expected): void
{
    if ($_SERVER['REQUEST_METHOD'] !== $expected) {
        jsonOut(['ok' => false, 'message' => "Method {$expected} required."], 405);
    }
}

/**
 * The signed-in user, re-read from MySQL on each request so that a role change
 * or a deactivated account takes effect immediately, without a new login.
 */
function currentSessionUser(): ?array
{
    if (empty($_SESSION['user']['id'])) {
        return null;
    }

    static $user = null;
    if ($user === null) {
        $stmt = getDB()->prepare(
            "SELECT u.id, u.full_name AS name, u.email, u.phone, r.role_name AS role
             FROM users u
             INNER JOIN roles r ON u.role_id = r.id
             WHERE u.id = ? AND u.is_active = 1"
        );
        $stmt->execute([$_SESSION['user']['id']]);
        $user = $stmt->fetch() ?: null;
        if ($user === null) {
            unset($_SESSION['user']);
            return null;
        }
        $user['id'] = (int)$user['id'];
        $_SESSION['user'] = $user;
    }
    return $user;
}

/** Permissions of a user's role, from config/permissions.php. */
function userPermissions(?array $user): array
{
    static $roles = null;
    $roles ??= require __DIR__ . '/config/permissions.php';
    return $user ? array_values($roles[$user['role']] ?? []) : [];
}

function userCan(?array $user, string $permission): bool
{
    return in_array($permission, userPermissions($user), true);
}

function requireLogin(): array
{
    $user = currentSessionUser();
    if (!$user) {
        jsonOut(['ok' => false, 'message' => 'Please sign in first.'], 401);
    }
    return $user;
}

function requirePermission(string $permission): array
{
    $user = requireLogin();
    if (!userCan($user, $permission)) {
        jsonOut(['ok' => false, 'message' => 'Your role does not have permission to do this.'], 403);
    }
    return $user;
}

function getTimeSlots(): array
{
    return ['09:00 AM', '11:00 AM', '01:00 PM', '03:00 PM', '05:00 PM', '06:30 PM'];
}

// ============================================================================
// Handlers
// ============================================================================
function handleBootstrap(PDO $pdo): void
{
    $services      = $pdo->query("SELECT * FROM services WHERE is_active = 1 ORDER BY id ASC")->fetchAll();
    $categories    = $pdo->query("SELECT * FROM categories ORDER BY name ASC")->fetchAll();
    $subCategories = $pdo->query(
        "SELECT sc.*, c.name AS category_name
         FROM sub_categories sc
         INNER JOIN categories c ON sc.category_id = c.id
         ORDER BY c.name ASC, sc.name ASC"
    )->fetchAll();
    $products      = $pdo->query(
        "SELECT p.*,
                COALESCE(c.name, p.category) AS category_name,
                COALESCE(sc.name, '') AS sub_category_name
         FROM products p
         LEFT JOIN categories c ON p.category_id = c.id
         LEFT JOIN sub_categories sc ON p.sub_category_id = sc.id
         ORDER BY p.id ASC"
    )->fetchAll();
    $gallery       = $pdo->query("SELECT * FROM gallery ORDER BY id DESC")->fetchAll();
    $user          = currentSessionUser();

    $bookings = [];
    $orders   = [];

    if ($user) {
        $isStaff = in_array($user['role'], ['admin', 'moderator'], true);
        if ($isStaff) {
            $bookings = !userCan($user, 'bookings') ? [] : $pdo->query(
                "SELECT b.*, COALESCE(u.full_name, b.guest_name, 'Guest Driver') AS customer_name, s.title AS service_title
                 FROM bookings b
                 LEFT JOIN users u ON b.user_id = u.id
                 LEFT JOIN services s ON b.service_id = s.id
                 ORDER BY b.id DESC"
            )->fetchAll();

            $orders = !userCan($user, 'orders') ? [] : $pdo->query(
                "SELECT o.*, COALESCE(u.full_name, o.guest_name, 'Guest') AS customer_name,
                        COALESCE(u.phone, o.guest_phone, '') AS customer_phone
                 FROM orders o
                 LEFT JOIN users u ON o.user_id = u.id
                 ORDER BY o.id DESC"
            )->fetchAll();
        } else {
            $bStmt = $pdo->prepare(
                "SELECT b.*, s.title AS service_title
                 FROM bookings b
                 LEFT JOIN services s ON b.service_id = s.id
                 WHERE b.user_id = ?
                 ORDER BY b.id DESC"
            );
            $bStmt->execute([$user['id']]);
            $bookings = $bStmt->fetchAll();

            $oStmt = $pdo->prepare(
                "SELECT o.* FROM orders o WHERE o.user_id = ? ORDER BY o.id DESC"
            );
            $oStmt->execute([$user['id']]);
            $orders = $oStmt->fetchAll();
        }

        // Attach items to orders
        if (!empty($orders)) {
            $itemStmt = $pdo->prepare(
                "SELECT oi.*, p.name AS product_name
                 FROM order_items oi
                 INNER JOIN products p ON oi.product_id = p.id
                 WHERE oi.order_id = ?"
            );
            foreach ($orders as &$ord) {
                $itemStmt->execute([$ord['id']]);
                $ord['items'] = $itemStmt->fetchAll();
            }
            unset($ord);
        }
    }

    $users = [];
    if (userCan($user, 'users')) {
        $users = $pdo->query(
            "SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.created_at, r.role_name
             FROM users u
             INNER JOIN roles r ON u.role_id = r.id
             ORDER BY r.id ASC, u.full_name ASC"
        )->fetchAll();
    }

    jsonOut([
        'ok'             => true,
        'permissions'    => userPermissions($user),
        'users'          => $users,
        'services'       => $services,
        'categories'     => $categories,
        'sub_categories' => $subCategories,
        'products'       => $products,
        'gallery'   => $gallery,
        'timeSlots' => getTimeSlots(),
        'user'      => $user,
        'bookings'  => $bookings,
        'orders'    => $orders,
    ]);
}

function handleCheckSlots(PDO $pdo): void
{
    $date = $_GET['date'] ?? '';
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
        jsonOut(['ok' => true, 'booked_slots' => []]);
    }

    $stmt = $pdo->prepare(
        "SELECT time_slot FROM bookings WHERE booking_date = ? AND status != 'Cancelled'"
    );
    $stmt->execute([$date]);
    jsonOut([
        'ok'           => true,
        'booked_slots' => $stmt->fetchAll(PDO::FETCH_COLUMN),
    ]);
}

function handleTrack(PDO $pdo): void
{
    $q = trim($_GET['q'] ?? '');
    if ($q === '') {
        jsonOut(['ok' => false, 'message' => 'Please enter a Job Code or Vehicle Number.'], 400);
    }

    $stmt = $pdo->prepare(
        "SELECT b.*, s.title AS service_title
         FROM bookings b
         INNER JOIN services s ON b.service_id = s.id
         WHERE UPPER(b.job_code) = UPPER(?) OR UPPER(b.vehicle_number) = UPPER(?)
         ORDER BY b.id DESC
         LIMIT 1"
    );
    $stmt->execute([$q, $q]);
    $booking = $stmt->fetch();

    if (!$booking) {
        jsonOut(['ok' => false, 'message' => "No vehicle job found matching '{$q}'."], 404);
    }

    $logStmt = $pdo->prepare(
        "SELECT old_status, new_status, remark, changed_at
         FROM booking_status_logs
         WHERE booking_id = ?
         ORDER BY id DESC"
    );
    $logStmt->execute([$booking['id']]);
    $logs = $logStmt->fetchAll();

    jsonOut([
        'ok'      => true,
        'booking' => $booking,
        'logs'    => $logs,
    ]);
}

function handleCreateBooking(PDO $pdo, array $input): void
{
    $vehicleType   = trim($input['vehicle_type'] ?? '');
    $vehicleModel  = trim($input['vehicle_model'] ?? '');
    $vehicleNumber = strtoupper(trim($input['vehicle_number'] ?? ''));
    $serviceId     = (int)($input['service_id'] ?? 0);
    $bookingDate   = trim($input['booking_date'] ?? '');
    $timeSlot      = trim($input['time_slot'] ?? '');
    $notes         = trim($input['notes'] ?? '');
    $guestName     = trim($input['guest_name'] ?? 'Guest Driver');
    $guestPhone    = trim($input['guest_phone'] ?? '');

    $allowedTypes = ['Sedan', 'SUV', 'Hatchback', 'Van', 'Coupe', 'Other'];
    if (!in_array($vehicleType, $allowedTypes, true)) {
        $vehicleType = 'Other';
    }

    if ($vehicleModel === '' || $vehicleNumber === '' || $serviceId <= 0 || $bookingDate === '' || $timeSlot === '') {
        jsonOut(['ok' => false, 'message' => 'Please complete all required booking fields.'], 400);
    }

    // Check slot availability
    $chk = $pdo->prepare(
        "SELECT COUNT(*) FROM bookings WHERE booking_date = ? AND time_slot = ? AND status != 'Cancelled'"
    );
    $chk->execute([$bookingDate, $timeSlot]);
    if ((int)$chk->fetchColumn() > 0) {
        jsonOut(['ok' => false, 'message' => 'That time slot was just booked. Please select another.'], 409);
    }

    // Generate unique Job Code
    do {
        $jobCode = 'MZ-' . random_int(1044, 9999);
        $dup = $pdo->prepare("SELECT COUNT(*) FROM bookings WHERE job_code = ?");
        $dup->execute([$jobCode]);
    } while ((int)$dup->fetchColumn() > 0);

    $user = currentSessionUser();
    $userId = $user ? (int)$user['id'] : null;

    $stmt = $pdo->prepare(
        "INSERT INTO bookings (job_code, user_id, guest_name, guest_phone, vehicle_type, vehicle_model, vehicle_number, service_id, booking_date, time_slot, status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)"
    );
    $stmt->execute([
        $jobCode,
        $userId,
        $user ? null : $guestName,
        $user ? null : $guestPhone,
        $vehicleType,
        $vehicleModel,
        $vehicleNumber,
        $serviceId,
        $bookingDate,
        $timeSlot,
        $notes !== '' ? $notes : null,
    ]);

    $bookingId = (int)$pdo->lastInsertId();

    $logStmt = $pdo->prepare(
        "INSERT INTO booking_status_logs (booking_id, changed_by, old_status, new_status, remark)
         VALUES (?, ?, NULL, 'Pending', 'Booking created online')"
    );
    $logStmt->execute([$bookingId, $userId]);

    $srvStmt = $pdo->prepare("SELECT title FROM services WHERE id = ?");
    $srvStmt->execute([$serviceId]);
    $srvTitle = $srvStmt->fetchColumn() ?: 'Service';

    jsonOut([
        'ok'      => true,
        'booking' => [
            'id'             => $bookingId,
            'job_code'       => $jobCode,
            'service_title'  => $srvTitle,
            'vehicle_type'   => $vehicleType,
            'vehicle_model'  => $vehicleModel,
            'vehicle_number' => $vehicleNumber,
            'booking_date'   => $bookingDate,
            'time_slot'      => $timeSlot,
        ],
    ]);
}

function handleLogin(PDO $pdo, array $input): void
{
    $email    = strtolower(trim($input['email'] ?? ''));
    $password = (string)($input['password'] ?? '');

    if ($email === '' || $password === '') {
        jsonOut(['ok' => false, 'message' => 'Email and password are required.'], 400);
    }

    $stmt = $pdo->prepare(
        "SELECT u.id, u.full_name, u.email, u.phone, u.password_hash, u.is_active, r.role_name
         FROM users u
         INNER JOIN roles r ON u.role_id = r.id
         WHERE LOWER(u.email) = ?
         LIMIT 1"
    );
    $stmt->execute([$email]);
    $row = $stmt->fetch();

    if (!$row || !password_verify($password, $row['password_hash'])) {
        jsonOut(['ok' => false, 'message' => 'Invalid email or password.'], 401);
    }

    if ((int)$row['is_active'] !== 1) {
        jsonOut(['ok' => false, 'message' => 'Your account is deactivated.'], 403);
    }

    $sessionUser = [
        'id'    => (int)$row['id'],
        'name'  => $row['full_name'],
        'email' => $row['email'],
        'phone' => $row['phone'],
        'role'  => $row['role_name'],
    ];
    $_SESSION['user'] = $sessionUser;

    jsonOut(['ok' => true, 'user' => $sessionUser]);
}

function handleRegister(PDO $pdo, array $input): void
{
    $name     = trim($input['name'] ?? '');
    $phone    = trim($input['phone'] ?? '');
    $email    = strtolower(trim($input['email'] ?? ''));
    $password = (string)($input['password'] ?? '');

    if ($name === '' || $phone === '' || $email === '' || strlen($password) < 6) {
        jsonOut(['ok' => false, 'message' => 'All fields are required (password min 6 chars).'], 400);
    }

    $chk = $pdo->prepare("SELECT COUNT(*) FROM users WHERE LOWER(email) = ?");
    $chk->execute([$email]);
    if ((int)$chk->fetchColumn() > 0) {
        jsonOut(['ok' => false, 'message' => 'An account with this email already exists.'], 409);
    }

    $roleStmt = $pdo->prepare("SELECT id FROM roles WHERE role_name = 'user' LIMIT 1");
    $roleStmt->execute();
    $roleId = (int)$roleStmt->fetchColumn();

    if ($roleId <= 0) {
        $pdo->exec("INSERT IGNORE INTO roles (role_name, description) VALUES ('user', 'Registered customer')");
        $roleStmt->execute();
        $roleId = (int)$roleStmt->fetchColumn();
    }

    $hash = password_hash($password, PASSWORD_BCRYPT);
    $ins = $pdo->prepare(
        "INSERT INTO users (role_id, full_name, email, phone, password_hash, is_active)
         VALUES (?, ?, ?, ?, ?, 1)"
    );
    $ins->execute([$roleId, $name, $email, $phone, $hash]);
    $userId = (int)$pdo->lastInsertId();

    $sessionUser = [
        'id'    => $userId,
        'name'  => $name,
        'email' => $email,
        'phone' => $phone,
        'role'  => 'user',
    ];
    $_SESSION['user'] = $sessionUser;

    jsonOut(['ok' => true, 'user' => $sessionUser]);
}

function handleCreateOrder(PDO $pdo, array $input): void
{
    $customerName    = trim($input['customer_name'] ?? '');
    $customerPhone   = trim($input['customer_phone'] ?? '');
    $shippingAddress = trim($input['shipping_address'] ?? '');
    $paymentMethod   = trim($input['payment_method'] ?? 'COD');
    $slipDataUrl     = $input['slip_image'] ?? null;
    $items           = $input['items'] ?? [];

    if (!in_array($paymentMethod, ['COD', 'BANK_TRANSFER'], true)) {
        $paymentMethod = 'COD';
    }

    if ($customerName === '' || $customerPhone === '' || $shippingAddress === '' || !is_array($items) || empty($items)) {
        jsonOut(['ok' => false, 'message' => 'Please complete shipping details and ensure cart is not empty.'], 400);
    }

    $slipPath = null;
    if ($paymentMethod === 'BANK_TRANSFER') {
        if (empty($slipDataUrl) || !is_string($slipDataUrl)) {
            jsonOut(['ok' => false, 'message' => 'Bank transfer slip image is required.'], 400);
        }
        $slipPath = saveBase64Image($slipDataUrl, 'slips');
        if (!$slipPath) {
            jsonOut(['ok' => false, 'message' => 'Invalid bank transfer slip image format.'], 400);
        }
    }

    $pdo->beginTransaction();
    try {
        $totalAmount = 0.0;
        $validatedItems = [];

        $prodStmt = $pdo->prepare("SELECT id, name, price, stock_qty FROM products WHERE id = ? FOR UPDATE");
        foreach ($items as $it) {
            $pid = (int)($it['productId'] ?? 0);
            $qty = (int)($it['qty'] ?? 0);
            if ($pid <= 0 || $qty <= 0) {
                throw new RuntimeException('Invalid cart item.');
            }
            $prodStmt->execute([$pid]);
            $prod = $prodStmt->fetch();
            if (!$prod || (int)$prod['stock_qty'] < $qty) {
                throw new RuntimeException('Insufficient stock for ' . ($prod['name'] ?? 'requested item'));
            }
            $linePrice = (float)$prod['price'];
            $totalAmount += $linePrice * $qty;
            $validatedItems[] = [
                'product_id' => $pid,
                'quantity'   => $qty,
                'unit_price' => $linePrice,
            ];
        }

        do {
            $orderCode = 'ORD-' . random_int(1000, 9999);
            $dup = $pdo->prepare("SELECT COUNT(*) FROM orders WHERE order_code = ?");
            $dup->execute([$orderCode]);
        } while ((int)$dup->fetchColumn() > 0);

        $user = currentSessionUser();
        $userId = $user ? (int)$user['id'] : null;

        $ordStmt = $pdo->prepare(
            "INSERT INTO orders (order_code, user_id, guest_name, guest_phone, shipping_address, total_amount, payment_method, slip_image, order_status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Pending')"
        );
        $ordStmt->execute([
            $orderCode,
            $userId,
            $user ? null : $customerName,
            $user ? null : $customerPhone,
            $shippingAddress,
            $totalAmount,
            $paymentMethod,
            $slipPath,
        ]);
        $orderId = (int)$pdo->lastInsertId();

        $oiStmt = $pdo->prepare(
            "INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)"
        );
        $stkStmt = $pdo->prepare(
            "UPDATE products SET stock_qty = stock_qty - ? WHERE id = ?"
        );

        foreach ($validatedItems as $vi) {
            $oiStmt->execute([$orderId, $vi['product_id'], $vi['quantity'], $vi['unit_price']]);
            $stkStmt->execute([$vi['quantity'], $vi['product_id']]);
        }

        $pdo->commit();
        jsonOut([
            'ok'         => true,
            'order_code' => $orderCode,
            'total'      => $totalAmount,
        ]);
    } catch (Throwable $e) {
        $pdo->rollBack();
        jsonOut(['ok' => false, 'message' => $e->getMessage()], 400);
    }
}

function saveBase64Image(string $dataUrl, string $subfolder): ?string
{
    if (!preg_match('/^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/i', $dataUrl, $matches)) {
        return null;
    }
    $ext = strtolower($matches[1]);
    if ($ext === 'jpeg') $ext = 'jpg';
    $binary = base64_decode($matches[2], true);
    if ($binary === false || strlen($binary) > 5242880) {
        return null;
    }

    $dir = __DIR__ . '/assets/uploads/' . $subfolder;
    if (!is_dir($dir) && !mkdir($dir, 0755, true)) {
        return null;
    }
    $filename = uniqid('mz_', true) . '.' . $ext;
    if (file_put_contents($dir . '/' . $filename, $binary) === false) {
        return null;
    }
    return 'assets/uploads/' . $subfolder . '/' . $filename;
}

// ============================================================================
// Admin / Moderator Handlers
// ============================================================================
function handleAdminBookingStatus(PDO $pdo, array $input): void
{
    $id     = (int)($input['id'] ?? 0);
    $status = trim($input['status'] ?? '');
    $allowed = ['Pending', 'Approved', 'In Progress', 'Washing/Detailing', 'Ready for Pickup', 'Cancelled'];
    if ($id <= 0 || !in_array($status, $allowed, true)) {
        jsonOut(['ok' => false, 'message' => 'Invalid booking or status.'], 400);
    }

    $curStmt = $pdo->prepare("SELECT status FROM bookings WHERE id = ?");
    $curStmt->execute([$id]);
    $oldStatus = $curStmt->fetchColumn();
    if ($oldStatus === false) {
        jsonOut(['ok' => false, 'message' => 'Booking not found.'], 404);
    }

    $user = currentSessionUser();
    $upd = $pdo->prepare("UPDATE bookings SET status = ?, updated_by = ? WHERE id = ?");
    $upd->execute([$status, $user['id'], $id]);

    $log = $pdo->prepare(
        "INSERT INTO booking_status_logs (booking_id, changed_by, old_status, new_status, remark)
         VALUES (?, ?, ?, ?, 'Updated from Admin Command Center')"
    );
    $log->execute([$id, $user['id'], $oldStatus, $status]);

    jsonOut(['ok' => true]);
}

function handleAdminSetUserRole(PDO $pdo, array $input): void
{
    $id   = (int)($input['id'] ?? 0);
    $role = trim($input['role'] ?? '');

    // Also guarantees that at least one admin always remains.
    if ($id === currentSessionUser()['id']) {
        jsonOut(['ok' => false, 'message' => 'You cannot change your own role.'], 400);
    }

    $roleStmt = $pdo->prepare("SELECT id FROM roles WHERE role_name = ?");
    $roleStmt->execute([$role]);
    $roleId = $roleStmt->fetchColumn();
    $userStmt = $pdo->prepare("SELECT COUNT(*) FROM users WHERE id = ?");
    $userStmt->execute([$id]);
    if ($roleId === false || (int)$userStmt->fetchColumn() === 0) {
        jsonOut(['ok' => false, 'message' => 'Invalid user or role.'], 400);
    }

    $upd = $pdo->prepare("UPDATE users SET role_id = ? WHERE id = ?");
    $upd->execute([$roleId, $id]);
    jsonOut(['ok' => true]);
}

function handleAdminDeleteBooking(PDO $pdo, array $input): void
{
    $id = (int)($input['id'] ?? 0);
    $stmt = $pdo->prepare("DELETE FROM bookings WHERE id = ?");
    $stmt->execute([$id]);
    jsonOut(['ok' => true]);
}

function handleAdminSaveProduct(PDO $pdo, array $input): void
{
    $id            = (int)($input['id'] ?? 0);
    $name          = trim($input['name'] ?? '');
    $categoryId    = (int)($input['category_id'] ?? 0);
    $subCategoryId = (int)($input['sub_category_id'] ?? 0);
    $price         = (float)($input['price'] ?? 0);
    $stock         = (int)($input['stock_qty'] ?? 0);
    $desc          = trim($input['description'] ?? '');
    $img           = trim($input['image_url'] ?? '');

    $catName = trim($input['category'] ?? 'Other');
    if ($categoryId > 0) {
        $cStmt = $pdo->prepare("SELECT id, name FROM categories WHERE id = ?");
        $cStmt->execute([$categoryId]);
        $catRow = $cStmt->fetch();
        if (!$catRow) {
            jsonOut(['ok' => false, 'message' => 'Selected category does not exist.'], 400);
        }
        $catName = $catRow['name'];
    } else {
        $categoryId = null;
    }

    if ($subCategoryId > 0) {
        $scStmt = $pdo->prepare("SELECT id, category_id FROM sub_categories WHERE id = ?");
        $scStmt->execute([$subCategoryId]);
        $scRow = $scStmt->fetch();
        if (!$scRow || ($categoryId !== null && (int)$scRow['category_id'] !== $categoryId)) {
            jsonOut(['ok' => false, 'message' => 'Selected sub-category does not match the category.'], 400);
        }
    } else {
        $subCategoryId = null;
    }

    if (strpos($img, 'data:image/') === 0) {
        $saved = saveBase64Image($img, 'products');
        if ($saved) $img = $saved;
    }

    if ($id > 0) {
        $stmt = $pdo->prepare(
            "UPDATE products
             SET name = ?, category = ?, category_id = ?, sub_category_id = ?, price = ?, stock_qty = ?, description = ?, image_url = ?
             WHERE id = ?"
        );
        $stmt->execute([$name, $catName, $categoryId, $subCategoryId, $price, $stock, $desc, $img, $id]);
    } else {
        $stmt = $pdo->prepare(
            "INSERT INTO products (name, category, category_id, sub_category_id, price, stock_qty, description, image_url)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
        );
        $stmt->execute([$name, $catName, $categoryId, $subCategoryId, $price, $stock, $desc, $img]);
    }
    jsonOut(['ok' => true]);
}

function handleAdminSaveCategory(PDO $pdo, array $input): void
{
    $id   = (int)($input['id'] ?? 0);
    $name = trim($input['name'] ?? '');
    $desc = trim($input['description'] ?? '');

    if ($name === '') {
        jsonOut(['ok' => false, 'message' => 'Category name is required.'], 400);
    }

    $dup = $pdo->prepare("SELECT id FROM categories WHERE LOWER(name) = LOWER(?) AND id != ?");
    $dup->execute([$name, $id]);
    if ($dup->fetchColumn()) {
        jsonOut(['ok' => false, 'message' => 'A category with this name already exists.'], 409);
    }

    if ($id > 0) {
        $stmt = $pdo->prepare("UPDATE categories SET name = ?, description = ? WHERE id = ?");
        $stmt->execute([$name, $desc !== '' ? $desc : null, $id]);
        $pdo->prepare("UPDATE products SET category = ? WHERE category_id = ?")->execute([$name, $id]);
    } else {
        $stmt = $pdo->prepare("INSERT INTO categories (name, description) VALUES (?, ?)");
        $stmt->execute([$name, $desc !== '' ? $desc : null]);
    }
    jsonOut(['ok' => true]);
}

function handleAdminDeleteCategory(PDO $pdo, array $input): void
{
    $id = (int)($input['id'] ?? 0);
    $stmt = $pdo->prepare("DELETE FROM categories WHERE id = ?");
    $stmt->execute([$id]);
    jsonOut(['ok' => true]);
}

function handleAdminSaveSubCategory(PDO $pdo, array $input): void
{
    $id         = (int)($input['id'] ?? 0);
    $categoryId = (int)($input['category_id'] ?? 0);
    $name       = trim($input['name'] ?? '');
    $desc       = trim($input['description'] ?? '');

    if ($categoryId <= 0 || $name === '') {
        jsonOut(['ok' => false, 'message' => 'Parent category and sub-category name are required.'], 400);
    }

    $dup = $pdo->prepare("SELECT id FROM sub_categories WHERE category_id = ? AND LOWER(name) = LOWER(?) AND id != ?");
    $dup->execute([$categoryId, $name, $id]);
    if ($dup->fetchColumn()) {
        jsonOut(['ok' => false, 'message' => 'This sub-category already exists under the selected category.'], 409);
    }

    if ($id > 0) {
        $stmt = $pdo->prepare("UPDATE sub_categories SET category_id = ?, name = ?, description = ? WHERE id = ?");
        $stmt->execute([$categoryId, $name, $desc !== '' ? $desc : null, $id]);
    } else {
        $stmt = $pdo->prepare("INSERT INTO sub_categories (category_id, name, description) VALUES (?, ?, ?)");
        $stmt->execute([$categoryId, $name, $desc !== '' ? $desc : null]);
    }
    jsonOut(['ok' => true]);
}

function handleAdminDeleteSubCategory(PDO $pdo, array $input): void
{
    $id = (int)($input['id'] ?? 0);
    $stmt = $pdo->prepare("DELETE FROM sub_categories WHERE id = ?");
    $stmt->execute([$id]);
    jsonOut(['ok' => true]);
}

function handleAdminDeleteProduct(PDO $pdo, array $input): void
{
    $id = (int)($input['id'] ?? 0);
    $stmt = $pdo->prepare("DELETE FROM products WHERE id = ?");
    $stmt->execute([$id]);
    jsonOut(['ok' => true]);
}

function handleAdminSaveService(PDO $pdo, array $input): void
{
    $id    = (int)($input['id'] ?? 0);
    $title = trim($input['title'] ?? '');
    $cat   = trim($input['category'] ?? 'Service');
    $price = (float)($input['base_price'] ?? 0);
    $hours = (float)($input['duration_hours'] ?? 1.0);
    $desc  = trim($input['description'] ?? '');

    if (!in_array($cat, ['Service', 'Modifying', 'Detailing'], true)) $cat = 'Service';

    if ($id > 0) {
        $stmt = $pdo->prepare(
            "UPDATE services SET title = ?, category = ?, base_price = ?, duration_hours = ?, description = ? WHERE id = ?"
        );
        $stmt->execute([$title, $cat, $price, $hours, $desc, $id]);
    } else {
        $stmt = $pdo->prepare(
            "INSERT INTO services (title, category, base_price, duration_hours, description, is_active) VALUES (?, ?, ?, ?, ?, 1)"
        );
        $stmt->execute([$title, $cat, $price, $hours, $desc]);
    }
    jsonOut(['ok' => true]);
}

function handleAdminDeleteService(PDO $pdo, array $input): void
{
    $id = (int)($input['id'] ?? 0);
    $stmt = $pdo->prepare("DELETE FROM services WHERE id = ?");
    $stmt->execute([$id]);
    jsonOut(['ok' => true]);
}

function handleAdminOrderStatus(PDO $pdo, array $input): void
{
    $id     = (int)($input['id'] ?? 0);
    $status = trim($input['order_status'] ?? '');
    $allowed = ['Pending', 'Slip Verified', 'Packed', 'Dispatched', 'Delivered', 'Cancelled'];
    if ($id <= 0 || !in_array($status, $allowed, true)) {
        jsonOut(['ok' => false, 'message' => 'Invalid order or status.'], 400);
    }

    $user = currentSessionUser();
    $stmt = $pdo->prepare("UPDATE orders SET order_status = ?, verified_by = ? WHERE id = ?");
    $stmt->execute([$status, $user['id'], $id]);
    jsonOut(['ok' => true]);
}

function handleAdminSaveGallery(PDO $pdo, array $input): void
{
    $title   = trim($input['title'] ?? '');
    $vehicle = trim($input['vehicle_name'] ?? '');
    $before  = trim($input['before_image'] ?? '');
    $after   = trim($input['after_image'] ?? '');
    $desc    = trim($input['description'] ?? '');
    $user    = currentSessionUser();

    $stmt = $pdo->prepare(
        "INSERT INTO gallery (title, vehicle_name, before_image, after_image, description, uploaded_by)
         VALUES (?, ?, ?, ?, ?, ?)"
    );
    $stmt->execute([$title, $vehicle, $before, $after, $desc, $user['id']]);
    jsonOut(['ok' => true]);
}

function handleAdminDeleteGallery(PDO $pdo, array $input): void
{
    $id = (int)($input['id'] ?? 0);
    $stmt = $pdo->prepare("DELETE FROM gallery WHERE id = ?");
    $stmt->execute([$id]);
    jsonOut(['ok' => true]);
}

// ============================================================================
// Auto-Seed Demo Data when Tables are Empty
// ============================================================================
function ensureDemoDataSeeded(PDO $pdo): void
{
    $roleCount = (int)$pdo->query("SELECT COUNT(*) FROM roles")->fetchColumn();
    if ($roleCount === 0) {
        $pdo->exec(
            "INSERT IGNORE INTO roles (role_name, description) VALUES
            ('admin', 'Full system access, pricing, users, inventory, and reports'),
            ('moderator', 'Manage bookings, live job statuses, order slip verification, and gallery'),
            ('user', 'Registered customer with digital service book and order history'),
            ('guest', 'Unauthenticated visitor (browse, estimate, tracker, optional guest checkout)')"
        );
    }

    $userCount = (int)$pdo->query("SELECT COUNT(*) FROM users")->fetchColumn();
    if ($userCount > 0) {
        return;
    }
    resetDemoData($pdo);
}

function resetDemoData(PDO $pdo): void
{
    $pdo->exec("SET FOREIGN_KEY_CHECKS = 0");
    $pdo->exec("TRUNCATE TABLE order_items");
    $pdo->exec("TRUNCATE TABLE orders");
    $pdo->exec("TRUNCATE TABLE booking_status_logs");
    $pdo->exec("TRUNCATE TABLE bookings");
    $pdo->exec("TRUNCATE TABLE gallery");
    $pdo->exec("TRUNCATE TABLE products");
    $pdo->exec("TRUNCATE TABLE services");
    $pdo->exec("TRUNCATE TABLE users");
    $pdo->exec("SET FOREIGN_KEY_CHECKS = 1");

    // Lookup role IDs
    $roleIds = [];
    foreach ($pdo->query("SELECT id, role_name FROM roles")->fetchAll() as $r) {
        $roleIds[$r['role_name']] = (int)$r['id'];
    }

    // Users
    $uStmt = $pdo->prepare(
        "INSERT INTO users (role_id, full_name, email, phone, password_hash, is_active) VALUES (?, ?, ?, ?, ?, 1)"
    );
    $uStmt->execute([$roleIds['admin'], 'MOD Zone Admin', 'admin@modzone.lk', '+94 77 123 4567', password_hash('admin123', PASSWORD_BCRYPT)]);
    $uStmt->execute([$roleIds['user'], 'Kasun Perera', 'kasun@example.com', '+94 71 987 6543', password_hash('user123', PASSWORD_BCRYPT)]);

    // Services
    $sStmt = $pdo->prepare(
        "INSERT INTO services (title, category, description, base_price, duration_hours, is_active) VALUES (?, ?, ?, ?, ?, 1)"
    );
    $services = [
        ['Full Synthetic Oil & Filter Service', 'Service', 'Complete engine oil flush, premium 5W-30/5W-40 full synthetic oil, OEM oil filter, and 35-point safety inspection.', 18500, 1.5],
        ['Performance Brake Overhaul', 'Service', 'Slotted brake rotor replacement, ceramic low-dust pads, caliper servicing, and DOT 4 brake fluid bleed.', 48000, 3.0],
        ['Complete 60,000km Major Tune-Up', 'Service', 'Spark plugs, air & cabin filters, transmission fluid check, coolant flush, and OBD-II full diagnostics.', 68000, 4.5],
        ['Stage 1 ECU Remap & Dyno Tune', 'Modifying', 'Custom dyno-calibrated ECU software optimization for +15-30% horsepower and sharper throttle response.', 95000, 3.5],
        ['Cat-Back Stainless Exhaust Install', 'Modifying', 'Precision TIG-welded stainless steel cat-back exhaust installation with valved tips for aggressive tone.', 145000, 4.0],
        ['Coilover Suspension & Alignment', 'Modifying', 'Height and damping-adjustable coilover kit installation with corner balancing and 4-wheel laser alignment.', 115000, 5.0],
        ['2-Stage Paint Correction', 'Detailing', 'Machine compound and jeweling polish to remove 85%+ swirl marks, light scratches, and oxidation.', 55000, 6.0],
        ['9H Graphene Ceramic Coating', 'Detailing', '5-year hydrophobic ceramic shield across paintwork, wheel faces, and exterior trim for mirror gloss.', 125000, 8.0],
        ['Deep Interior Steam & Leather Care', 'Detailing', 'Alcantara & leather deep conditioning, ozone odor elimination, and steam sanitization of all cabin surfaces.', 28000, 3.0],
    ];
    foreach ($services as $sv) {
        $sStmt->execute($sv);
    }

    // Products
    $pStmt = $pdo->prepare(
        "INSERT INTO products (name, category, price, stock_qty, description, image_url) VALUES (?, ?, ?, ?, ?, ?)"
    );
    $products = [
        ['GT Carbon Fiber Rear Wing Spoiler', 'Spoilers', 118000, 6, 'Lightweight 2x2 twill dry carbon fiber rear wing with CNC-machined aluminum uprights.', 'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=800&q=80'],
        ['Ducktail Gloss Black Trunk Lip', 'Spoilers', 34500, 14, 'OEM+ aggressive ducktail trunk spoiler finished in UV-resistant gloss piano black ABS.', 'https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=800&q=80'],
        ['APEX-R 18x9.5 Forged Alloy Wheels (Set of 4)', 'Wheels', 385000, 3, 'Flow-formed lightweight motorsport wheels in Satin Bronze, 5x114.3 bolt pattern.', 'https://images.unsplash.com/photo-1600712242805-5f78671b24da?auto=format&fit=crop&w=800&q=80'],
        ['TrackSpec 19-inch Matte Gunmetal Rim (Single)', 'Wheels', 89000, 10, 'High-strength concave 10-spoke alloy wheel engineered for big brake clearance.', 'https://images.unsplash.com/photo-1626668893632-6f3a4466d22f?auto=format&fit=crop&w=800&q=80'],
        ['Matrix Bi-LED Projector Headlight Kit', 'Lighting', 64000, 9, '6000K pure white 55W Bi-LED projector retrofit kit with sequential DRL halo rings.', 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=800&q=80'],
        ['Smoked Sequential LED Tail Lights', 'Lighting', 92000, 2, 'Plug-and-play smoked housing LED tail lights featuring dynamic startup animation.', 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=800&q=80'],
        ['Motul 300V 5W-40 Ester Core Racing Oil (5L)', 'Oils', 26500, 22, '100% synthetic motorsport ester-based engine oil for high-RPM and turbocharged engines.', 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=800&q=80'],
        ['Liqui Moly Ceratec Friction Modifier (300ml)', 'Oils', 9800, 28, 'High-tech ceramic wear-protection additive reducing friction and engine wear.', 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=800&q=80'],
        ['MOD Zone Pro Ceramic Wash & Seal Kit', 'Detailing Kits', 24500, 15, 'Complete 5-piece kit: pH-neutral snow foam, SiO2 spray sealant, and microfiber mitt.', 'https://images.unsplash.com/photo-1607860108855-64acf2078ed9?auto=format&fit=crop&w=800&q=80'],
        ['Interior Alcantara & Leather Care Bundle', 'Detailing Kits', 16500, 3, 'Gentle foaming cleanser, matte UV leather conditioner, and horsehair brush.', 'https://images.unsplash.com/photo-1520340356584-f9917d1eea6f?auto=format&fit=crop&w=800&q=80'],
    ];
    foreach ($products as $pr) {
        $pStmt->execute($pr);
    }

    // Bookings
    $today = date('Y-m-d');
    $tomorrow = date('Y-m-d', strtotime('+1 day'));
    $bStmt = $pdo->prepare(
        "INSERT INTO bookings (job_code, user_id, guest_name, guest_phone, vehicle_type, vehicle_model, vehicle_number, service_id, booking_date, time_slot, status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    $bStmt->execute(['MZ-1041', 2, null, null, 'Sedan', '2021 Subaru WRX STI', 'CAB-8842', 4, $today, '09:00 AM', 'In Progress', 'Customer requested 95-octane safe street map.']);
    $bStmt->execute(['MZ-1042', 2, null, null, 'Coupe', '2019 BMW M340i', 'WP-KGA-2045', 8, $today, '11:00 AM', 'Washing/Detailing', 'Prep wash completed, applying second graphene ceramic layer.']);
    $bStmt->execute(['MZ-1043', null, 'Guest Driver', '+94 77 555 1122', 'Hatchback', '2022 Honda Civic Type R', 'WP-CBB-9910', 1, $tomorrow, '01:00 PM', 'Pending', 'Check brake pad thickness during oil service.']);

    // Orders
    $oStmt = $pdo->prepare(
        "INSERT INTO orders (order_code, user_id, shipping_address, total_amount, payment_method, slip_image, order_status)
         VALUES (?, ?, ?, ?, ?, ?, ?)"
    );
    $oStmt->execute(['ORD-1001', 2, 'No. 45 Galle Road, Colombo 03', 62800, 'COD', null, 'Delivered']);
    $oStmt->execute(['ORD-1002', 2, 'No. 45 Galle Road, Colombo 03', 34500, 'BANK_TRANSFER', 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=600&q=70', 'Pending']);

    $oiStmt = $pdo->prepare("INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)");
    $oiStmt->execute([1, 7, 2, 26500]);
    $oiStmt->execute([1, 8, 1, 9800]);
    $oiStmt->execute([2, 2, 1, 34500]);

    // Gallery
    $gStmt = $pdo->prepare(
        "INSERT INTO gallery (title, vehicle_name, before_image, after_image, description, uploaded_by) VALUES (?, ?, ?, ?, ?, 1)"
    );
    $gStmt->execute(['Swirl Removal & 9H Ceramic Shield', '2020 Porsche 911 Carrera S', 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?auto=format&fit=crop&w=900&q=70&sat=-70', 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=900&q=85', 'Full 2-stage paint correction followed by 9H graphene ceramic coating for deep wet-look gloss.']);
    $gStmt->execute(['Track Aero & Forged Wheel Setup', '2021 Nissan GT-R R35', 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=900&q=70&sat=-70', 'https://images.unsplash.com/photo-1544829099-b9a0c07fad1a?auto=format&fit=crop&w=900&q=85', 'Installed dry carbon GT wing, lowered on coilovers, and fitted 18-inch forged satin bronze wheels.']);
    $gStmt->execute(['Matte Chrome Delete & Smoked Lighting', '2022 Audi RS5 Sportback', 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=900&q=70&sat=-70', 'https://images.unsplash.com/photo-1614162692292-7ac56d7f7f1e?auto=format&fit=crop&w=900&q=85', 'Full gloss black trim conversion, smoked sequential tail lights, and caliper refinishing in Crimson Red.']);

    ensureCategorySchema($pdo, true);
}

/**
 * Ensures `categories` and `sub_categories` tables exist, links `products`
 * via foreign keys, and seeds default categories/sub-categories if empty.
 */
function ensureCategorySchema(PDO $pdo, bool $forceRelink = false): void
{
    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS `categories` (
            `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `name` VARCHAR(100) NOT NULL,
            `description` VARCHAR(255) DEFAULT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            UNIQUE KEY `uq_categories_name` (`name`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS `sub_categories` (
            `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
            `category_id` INT UNSIGNED NOT NULL,
            `name` VARCHAR(100) NOT NULL,
            `description` VARCHAR(255) DEFAULT NULL,
            `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (`id`),
            UNIQUE KEY `uq_sub_categories_cat_name` (`category_id`, `name`),
            KEY `idx_sub_categories_category_id` (`category_id`),
            CONSTRAINT `fk_sub_categories_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`)
                ON UPDATE CASCADE ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    $colCheck = $pdo->query("SHOW COLUMNS FROM `products` LIKE 'category_id'")->fetch();
    if (!$colCheck) {
        $pdo->exec("ALTER TABLE `products` MODIFY COLUMN `category` VARCHAR(100) NOT NULL DEFAULT 'Other'");
        $pdo->exec(
            "ALTER TABLE `products`
             ADD COLUMN `category_id` INT UNSIGNED DEFAULT NULL AFTER `category`,
             ADD COLUMN `sub_category_id` INT UNSIGNED DEFAULT NULL AFTER `category_id`,
             ADD KEY `idx_products_category_id` (`category_id`),
             ADD KEY `idx_products_sub_category_id` (`sub_category_id`),
             ADD CONSTRAINT `fk_products_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON UPDATE CASCADE ON DELETE SET NULL,
             ADD CONSTRAINT `fk_products_sub_category` FOREIGN KEY (`sub_category_id`) REFERENCES `sub_categories` (`id`) ON UPDATE CASCADE ON DELETE SET NULL"
        );
    }

    if ($forceRelink) {
        $pdo->exec("SET FOREIGN_KEY_CHECKS = 0");
        $pdo->exec("TRUNCATE TABLE `sub_categories`");
        $pdo->exec("TRUNCATE TABLE `categories`");
        $pdo->exec("SET FOREIGN_KEY_CHECKS = 1");
    }

    $catCount = (int)$pdo->query("SELECT COUNT(*) FROM `categories`")->fetchColumn();
    if ($catCount === 0) {
        $seedCats = [
            'Spoilers'       => ['Rear aero wings, ducktail lips, and trunk spoilers', ['Carbon Wings', 'Trunk Lips']],
            'Wheels'         => ['Forged and flow-formed motorsport alloy wheels', ['Forged Alloys', 'Single Rims']],
            'Lighting'       => ['Bi-LED headlights, sequential tail lights, and DRLs', ['Headlights', 'Tail Lights']],
            'Oils'           => ['Synthetic racing engine oils and friction additives', ['Engine Oils', 'Additives']],
            'Detailing Kits' => ['Ceramic wash kits, snow foams, and interior care', ['Exterior Kits', 'Interior Care']],
            'Other'          => ['Universal accessories and workshop hardware', ['Accessories']],
        ];

        $cIns = $pdo->prepare("INSERT INTO `categories` (`name`, `description`) VALUES (?, ?)");
        $scIns = $pdo->prepare("INSERT INTO `sub_categories` (`category_id`, `name`, `description`) VALUES (?, ?, ?)");

        foreach ($seedCats as $catName => [$catDesc, $subs]) {
            $cIns->execute([$catName, $catDesc]);
            $catId = (int)$pdo->lastInsertId();
            foreach ($subs as $subName) {
                $scIns->execute([$catId, $subName, $catName . ' - ' . $subName]);
            }
        }
    }

    $unlinked = $pdo->query("SELECT id, category FROM `products` WHERE `category_id` IS NULL")->fetchAll();
    if (!empty($unlinked)) {
        $cLookup = $pdo->prepare("SELECT id FROM `categories` WHERE LOWER(name) = LOWER(?) LIMIT 1");
        $scLookup = $pdo->prepare("SELECT id FROM `sub_categories` WHERE category_id = ? ORDER BY id ASC LIMIT 1");
        $pUpd = $pdo->prepare("UPDATE `products` SET category_id = ?, sub_category_id = ? WHERE id = ?");

        foreach ($unlinked as $prod) {
            $cLookup->execute([$prod['category']]);
            $catId = $cLookup->fetchColumn();
            if ($catId) {
                $scLookup->execute([$catId]);
                $subId = $scLookup->fetchColumn() ?: null;
                $pUpd->execute([(int)$catId, $subId ? (int)$subId : null, (int)$prod['id']]);
            }
        }
    }
}
