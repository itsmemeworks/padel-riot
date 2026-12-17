CREATE TABLE `riot_chats` (
	`squad` text NOT NULL,
	`game` text NOT NULL,
	`body` text NOT NULL,
	`count` integer NOT NULL,
	PRIMARY KEY(`squad`, `game`)
);
--> statement-breakpoint
CREATE TABLE `riot_matches` (
	`squad` text NOT NULL,
	`game` text NOT NULL,
	`body` text NOT NULL,
	`rev` integer NOT NULL,
	PRIMARY KEY(`squad`, `game`)
);
--> statement-breakpoint
CREATE INDEX `riot_match_changes` ON `riot_matches` (`squad`,`rev`,`game`);--> statement-breakpoint
CREATE TABLE `riot_photos` (
	`squad` text NOT NULL,
	`player` text NOT NULL,
	`body` text NOT NULL,
	PRIMARY KEY(`squad`, `player`)
);
--> statement-breakpoint
CREATE TABLE `riot_draws` (
	`squad` text NOT NULL,
	`game` text NOT NULL,
	`body` text NOT NULL,
	`seq` integer NOT NULL,
	PRIMARY KEY(`squad`, `game`, `seq`)
);
