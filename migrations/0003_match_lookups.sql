ALTER TABLE `riot_matches` ADD `starts` integer;--> statement-breakpoint
ALTER TABLE `riot_matches` ADD `source` text;--> statement-breakpoint
ALTER TABLE `riot_matches` ADD `cup` text;--> statement-breakpoint
ALTER TABLE `riot_matches` ADD `resolves` integer;--> statement-breakpoint
CREATE INDEX `riot_schedule` ON `riot_matches` (`squad`,`starts`);--> statement-breakpoint
CREATE INDEX `riot_sources` ON `riot_matches` (`squad`,`source`);--> statement-breakpoint
CREATE INDEX `riot_seasons` ON `riot_matches` (`squad`,`cup`);--> statement-breakpoint
CREATE INDEX `riot_open` ON `riot_matches` (`squad`,`resolves`);