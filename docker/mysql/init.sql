USE timelogdb;

CREATE TABLE time_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  log_date DATE NOT NULL,
  time_from TIME NOT NULL,
  time_to TIME NOT NULL,
  duration DECIMAL(5,2) NOT NULL,
  type ENUM('Functional','Support','Development') NOT NULL,
  description TEXT NOT NULL,
  remark TEXT,
  assigned_from VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
