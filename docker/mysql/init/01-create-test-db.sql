CREATE DATABASE IF NOT EXISTS komorebi_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON komorebi_test.* TO 'komorebi'@'%';
FLUSH PRIVILEGES;
