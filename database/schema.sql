-- MOD Zone - MySQL / MariaDB schema
-- Import:  mysql -u root < database/schema.sql   (or phpMyAdmin > Import)
-- Safe to re-run: existing tables and data are kept.
-- Demo data is inserted automatically by api.php on the first page load.

CREATE DATABASE IF NOT EXISTS mod_zone CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE mod_zone;

CREATE TABLE IF NOT EXISTS roles (
    id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    role_name VARCHAR(30) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO roles (id, role_name) VALUES (1, 'admin'), (2, 'moderator'), (3, 'user');

CREATE TABLE IF NOT EXISTS users (
    id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    role_id       INT UNSIGNED NOT NULL,
    full_name     VARCHAR(120) NOT NULL,
    email         VARCHAR(190) NOT NULL UNIQUE,
    phone         VARCHAR(30)  NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    is_active     TINYINT(1)   NOT NULL DEFAULT 1,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS services (
    id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    title          VARCHAR(150)  NOT NULL,
    category       ENUM('Service', 'Modifying', 'Detailing') NOT NULL DEFAULT 'Service',
    description    TEXT          NULL,
    base_price     DECIMAL(12,2) NOT NULL DEFAULT 0,
    duration_hours DECIMAL(4,1)  NOT NULL DEFAULT 1.0,
    is_active      TINYINT(1)    NOT NULL DEFAULT 1,
    created_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS products (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(180)  NOT NULL,
    category    ENUM('Spoilers', 'Wheels', 'Lighting', 'Oils', 'Detailing Kits', 'Other') NOT NULL DEFAULT 'Other',
    price       DECIMAL(12,2) NOT NULL DEFAULT 0,
    stock_qty   INT           NOT NULL DEFAULT 0,
    description TEXT          NULL,
    image_url   TEXT          NULL,
    created_at  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bookings (
    id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    job_code       VARCHAR(20)  NOT NULL UNIQUE,
    user_id        INT UNSIGNED NULL,
    guest_name     VARCHAR(120) NULL,
    guest_phone    VARCHAR(30)  NULL,
    vehicle_type   ENUM('Sedan', 'SUV', 'Hatchback', 'Van', 'Coupe', 'Other') NOT NULL DEFAULT 'Other',
    vehicle_model  VARCHAR(120) NOT NULL,
    vehicle_number VARCHAR(30)  NOT NULL,
    service_id     INT UNSIGNED NULL,
    booking_date   DATE         NOT NULL,
    time_slot      VARCHAR(20)  NOT NULL,
    status         ENUM('Pending', 'Approved', 'In Progress', 'Washing/Detailing', 'Ready for Pickup', 'Cancelled') NOT NULL DEFAULT 'Pending',
    notes          TEXT         NULL,
    updated_by     INT UNSIGNED NULL,
    created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_booking_slot (booking_date, time_slot),
    INDEX idx_booking_vehicle (vehicle_number),
    FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE SET NULL,
    FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL,
    FOREIGN KEY (updated_by) REFERENCES users(id)    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS booking_status_logs (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    booking_id INT UNSIGNED NOT NULL,
    changed_by INT UNSIGNED NULL,
    old_status VARCHAR(30)  NULL,
    new_status VARCHAR(30)  NOT NULL,
    remark     VARCHAR(255) NULL,
    changed_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE,
    FOREIGN KEY (changed_by) REFERENCES users(id)    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
    id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_code       VARCHAR(20)   NOT NULL UNIQUE,
    user_id          INT UNSIGNED  NULL,
    guest_name       VARCHAR(120)  NULL,
    guest_phone      VARCHAR(30)   NULL,
    shipping_address TEXT          NOT NULL,
    total_amount     DECIMAL(12,2) NOT NULL DEFAULT 0,
    payment_method   ENUM('COD', 'BANK_TRANSFER') NOT NULL DEFAULT 'COD',
    slip_image       TEXT          NULL,
    order_status     ENUM('Pending', 'Slip Verified', 'Packed', 'Dispatched', 'Delivered', 'Cancelled') NOT NULL DEFAULT 'Pending',
    verified_by      INT UNSIGNED  NULL,
    created_at       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id)     REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- A product that appears in an order cannot be deleted, so order history stays intact.
CREATE TABLE IF NOT EXISTS order_items (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id   INT UNSIGNED  NOT NULL,
    product_id INT UNSIGNED  NOT NULL,
    quantity   INT           NOT NULL,
    unit_price DECIMAL(12,2) NOT NULL,
    FOREIGN KEY (order_id)   REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- MEDIUMTEXT: the admin gallery form may store images inline as data URLs.
CREATE TABLE IF NOT EXISTS gallery (
    id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    title        VARCHAR(180) NOT NULL,
    vehicle_name VARCHAR(150) NOT NULL,
    before_image MEDIUMTEXT   NOT NULL,
    after_image  MEDIUMTEXT   NOT NULL,
    description  TEXT         NULL,
    uploaded_by  INT UNSIGNED NULL,
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
