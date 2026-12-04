-- PostgreSQL schema

CREATE TABLE company_documents (
	id SERIAL NOT NULL, 
	title VARCHAR(150), 
	content TEXT, 
	audience VARCHAR(40), 
	approved BOOLEAN, 
	PRIMARY KEY (id)
);

CREATE TABLE departments (
	id SERIAL NOT NULL, 
	code VARCHAR(12), 
	name VARCHAR(80), 
	description TEXT, 
	PRIMARY KEY (id), 
	UNIQUE (code)
);

CREATE TABLE simulations (
	id SERIAL NOT NULL, 
	slug VARCHAR(40), 
	title VARCHAR(120), 
	difficulty VARCHAR(10), 
	incident TEXT, 
	logs TEXT, 
	files JSON, 
	hints JSON, 
	PRIMARY KEY (id), 
	UNIQUE (slug)
);

CREATE TABLE training_modules (
	id SERIAL NOT NULL, 
	skill VARCHAR(60), 
	title VARCHAR(150), 
	description TEXT, 
	kind VARCHAR(20), 
	PRIMARY KEY (id)
);

CREATE TABLE users (
	id SERIAL NOT NULL, 
	email VARCHAR(120), 
	name VARCHAR(100), 
	password_hash VARCHAR(120), 
	role VARCHAR(12), 
	active BOOLEAN, 
	activation_token VARCHAR(64), 
	employee_code VARCHAR(20), 
	department_id INTEGER, 
	manager_id INTEGER, 
	joined_on DATE, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	UNIQUE (employee_code), 
	FOREIGN KEY(department_id) REFERENCES departments (id), 
	FOREIGN KEY(manager_id) REFERENCES users (id)
);

CREATE TABLE audit_logs (
	id SERIAL NOT NULL, 
	user_id INTEGER, 
	action VARCHAR(80), 
	detail TEXT, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE candidates (
	id SERIAL NOT NULL, 
	name VARCHAR(100), 
	email VARCHAR(120), 
	resume_text TEXT, 
	parsed JSON, 
	recommendations JSON, 
	interview_notes TEXT, 
	status VARCHAR(20), 
	approved_by INTEGER, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(approved_by) REFERENCES users (id)
);

CREATE TABLE chat_messages (
	id SERIAL NOT NULL, 
	user_id INTEGER, 
	role VARCHAR(10), 
	text TEXT, 
	sources JSON, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE daily_reports (
	id SERIAL NOT NULL, 
	user_id INTEGER, 
	raw_text TEXT, 
	summary JSON, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE employee_feedback (
	id SERIAL NOT NULL, 
	user_id INTEGER, 
	topic VARCHAR(80), 
	text TEXT, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE employee_training (
	id SERIAL NOT NULL, 
	user_id INTEGER, 
	module_id INTEGER, 
	status VARCHAR(15), 
	assigned_by INTEGER, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id), 
	FOREIGN KEY(module_id) REFERENCES training_modules (id), 
	FOREIGN KEY(assigned_by) REFERENCES users (id)
);

CREATE TABLE notifications (
	id SERIAL NOT NULL, 
	user_id INTEGER, 
	title VARCHAR(150), 
	body TEXT, 
	read BOOLEAN, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE onboarding_tasks (
	id SERIAL NOT NULL, 
	user_id INTEGER, 
	title VARCHAR(150), 
	day VARCHAR(30), 
	done BOOLEAN, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE organizational_issues (
	id SERIAL NOT NULL, 
	title VARCHAR(200), 
	evidence TEXT, 
	severity VARCHAR(10), 
	process VARCHAR(80), 
	status VARCHAR(15), 
	reviewer_id INTEGER, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(reviewer_id) REFERENCES users (id)
);

CREATE TABLE simulation_attempts (
	id SERIAL NOT NULL, 
	user_id INTEGER, 
	simulation_id INTEGER, 
	fix TEXT, 
	explanation TEXT, 
	hints_used INTEGER, 
	scores JSON, 
	feedback JSON, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id), 
	FOREIGN KEY(simulation_id) REFERENCES simulations (id)
);

CREATE TABLE skill_evidence (
	id SERIAL NOT NULL, 
	user_id INTEGER, 
	skill VARCHAR(60), 
	delta INTEGER, 
	source VARCHAR(80), 
	note TEXT, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE skill_profiles (
	id SERIAL NOT NULL, 
	user_id INTEGER, 
	skill VARCHAR(60), 
	level INTEGER, 
	evaluated BOOLEAN, 
	is_demo BOOLEAN, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE work_tasks (
	id SERIAL NOT NULL, 
	title VARCHAR(150), 
	assignee_id INTEGER, 
	assigner_id INTEGER, 
	priority VARCHAR(10), 
	status VARCHAR(15), 
	due DATE, 
	blocker TEXT, 
	PRIMARY KEY (id), 
	FOREIGN KEY(assignee_id) REFERENCES users (id), 
	FOREIGN KEY(assigner_id) REFERENCES users (id)
);
