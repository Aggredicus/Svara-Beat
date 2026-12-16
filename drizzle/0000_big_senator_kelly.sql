CREATE TABLE `runs` (
	`token` text PRIMARY KEY NOT NULL,
	`player` text NOT NULL,
	`song` integer NOT NULL,
	`started` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `runs_player_unique` ON `runs` (`player`);--> statement-breakpoint
CREATE INDEX `by_time` ON `runs` (`started`);--> statement-breakpoint
CREATE TABLE `scores` (
	`player` text PRIMARY KEY NOT NULL,
	`song` integer NOT NULL,
	`alias` text NOT NULL,
	`score` integer NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `by_song` ON `scores` (`song`,`score`);