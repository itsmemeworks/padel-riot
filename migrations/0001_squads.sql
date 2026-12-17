CREATE TABLE `riot_groups` (
	`id` text PRIMARY KEY NOT NULL,
	`rev` integer NOT NULL,
	`body` text NOT NULL,
	`bootstrap` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `setup_once` ON `riot_groups` (`bootstrap`);--> statement-breakpoint
CREATE TABLE `riot_limits` (
	`bucket` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`until` integer NOT NULL
);
