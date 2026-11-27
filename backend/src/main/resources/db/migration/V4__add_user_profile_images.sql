-- Add profile_image_url only if it does not exist.
SET @add_profile_image_url = IF(
    (
        SELECT COUNT(*)
        FROM information_schema.columns
        WHERE table_schema = DATABASE()
          AND table_name = 'users'
          AND column_name = 'profile_image_url'
    ) = 0,
    'ALTER TABLE users ADD COLUMN profile_image_url VARCHAR(1000) NULL',
    'SELECT 1'
);

PREPARE stmt1 FROM @add_profile_image_url;
EXECUTE stmt1;
DEALLOCATE PREPARE stmt1;


-- Add profile_image_data only if it does not exist.
SET @add_profile_image_data = IF(
    (
        SELECT COUNT(*)
        FROM information_schema.columns
        WHERE table_schema = DATABASE()
          AND table_name = 'users'
          AND column_name = 'profile_image_data'
    ) = 0,
    'ALTER TABLE users ADD COLUMN profile_image_data MEDIUMTEXT NULL',
    'SELECT 1'
);

PREPARE stmt2 FROM @add_profile_image_data;
EXECUTE stmt2;
DEALLOCATE PREPARE stmt2;