SET NAMES utf8mb4;
USE convene_db;

-- Master Benefit catalog required by PackageCatalog, check_sponsorship_approval, and Sponsor portfolio metrics.
INSERT IGNORE INTO `Benefit` (`benefit_id`, `name`, `description`, `category`)
VALUES (1, 'Best Paper Award Naming Rights', 'Exclusive right to name and fund a track Best Paper Award',
        'Naming Rights'),
       (2, 'VIP Exhibition Booth (6x6m)', 'Prime exhibition space in the main hall foyer with full AV setup', 'Booth'),
       (3, 'Standard Exhibition Booth (3x3m)', 'Standard exhibition booth in the main exhibition hall', 'Booth'),
       (4, 'Complimentary Conference Passes', 'All-access attendee passes for corporate delegates', 'Passes'),
       (5, 'Website & Proceedings Branding', 'Logo placement on conference website, bags, and proceedings', 'Branding');
