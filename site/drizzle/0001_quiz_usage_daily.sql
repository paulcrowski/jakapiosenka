CREATE TABLE `quiz_usage_daily` (
	`day` text NOT NULL,
	`event` text NOT NULL,
	`mode` text NOT NULL,
	`source` text NOT NULL,
	`total` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`day`, `event`, `mode`, `source`)
);
