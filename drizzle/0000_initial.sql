CREATE TABLE `entries` (
	`ticket` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tab` text NOT NULL,
	`userId` text NOT NULL,
	`username` text NOT NULL,
	`estimated` integer NOT NULL,
	`entered` integer,
	`exited` integer
);
--> statement-breakpoint
CREATE INDEX `queue_history` ON `entries` (`tab`,`exited`);--> statement-breakpoint
CREATE UNIQUE INDEX `one_active_ticket` ON `entries` (`tab`,`userId`) WHERE "entries"."exited" is null;--> statement-breakpoint
CREATE UNIQUE INDEX `one_holder` ON `entries` (`tab`) WHERE "entries"."exited" is null and "entries"."entered" is not null;--> statement-breakpoint
CREATE TABLE `heartbeats` (
	`id` integer PRIMARY KEY NOT NULL,
	`time` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `identities` (
	`userId` text PRIMARY KEY NOT NULL,
	`keyHash` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `legacy_imports` (
	`file` text PRIMARY KEY NOT NULL,
	`digest` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `events` (
	`id` text PRIMARY KEY NOT NULL,
	`correlation_id` text,
	`event_name` text NOT NULL,
	`client_id` text,
	`user_id` text,
	`message` text,
	`app_version` text NOT NULL,
	`server_device` text NOT NULL,
	`error_type` text,
	`error_code` text,
	`error_message` text,
	`log_level` text DEFAULT 'info' NOT NULL,
	`custom_dimensions` blob,
	`duration` integer,
	`start` integer NOT NULL,
	`end` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_event_name` ON `events` (`event_name`);--> statement-breakpoint
CREATE INDEX `idx_user_id` ON `events` (`user_id`);--> statement-breakpoint
CREATE INDEX `idx_client_id` ON `events` (`client_id`);--> statement-breakpoint
CREATE INDEX `idx_log_level_start` ON `events` (`log_level`,`start`);