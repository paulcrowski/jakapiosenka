CREATE TABLE `music_rooms` (
	`code` text PRIMARY KEY NOT NULL,
	`host_hash` text NOT NULL,
	`players` text NOT NULL,
	`phase` text NOT NULL,
	`round` integer NOT NULL,
	`end_at` integer NOT NULL,
	`seconds` integer NOT NULL,
	`answer` text,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `music_scores` (
	`code` text NOT NULL,
	`round` integer NOT NULL,
	`seat` integer NOT NULL,
	`points` integer NOT NULL,
	PRIMARY KEY(`code`, `round`, `seat`)
);
--> statement-breakpoint
CREATE TABLE `music_seats` (
	`code` text NOT NULL,
	`seat` integer NOT NULL,
	`token_hash` text NOT NULL,
	PRIMARY KEY(`code`, `seat`)
);
