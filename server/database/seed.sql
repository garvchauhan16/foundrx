-- =============================================================================
-- FOUNDRX demo data. Run after schema.sql.
-- Every demo account uses the password: password123
-- Main demo account: demo@foundrx.com
-- =============================================================================
USE foundrx_app;

-- Skills catalogue
INSERT INTO skills (id, name, category) VALUES
(1,'React','Engineering'),(2,'JavaScript','Engineering'),(3,'TypeScript','Engineering'),
(4,'Node.js','Engineering'),(5,'Python','Engineering'),(6,'Java','Engineering'),
(7,'AI/ML','Engineering'),(8,'Data Science','Engineering'),(9,'Mobile (Flutter)','Engineering'),
(10,'Cloud & DevOps','Engineering'),(11,'UI/UX Design','Design'),(12,'Figma','Design'),
(13,'Brand Design','Design'),(14,'Product Management','Product'),(15,'User Research','Product'),
(16,'Sales','Business'),(17,'Business Development','Business'),(18,'Finance','Business'),
(19,'Operations','Business'),(20,'Marketing','Marketing'),(21,'Growth','Marketing'),
(22,'Content & Social','Marketing');

-- Interests catalogue
INSERT INTO interests (id, name) VALUES
(1,'AI'),(2,'SaaS'),(3,'Fintech'),(4,'EdTech'),(5,'HealthTech'),(6,'Climate'),
(7,'E-commerce'),(8,'Developer Tools'),(9,'Social Impact'),(10,'Gaming'),
(11,'AgriTech'),(12,'Creator Economy');

-- Users (password123 for everyone)
SET @pw = '$2b$10$wODfFE3yhNBvgFKdAdZ0T.yIdHqM5H7XRwlwe/IpXPnNSRhnrAC0i';
INSERT INTO users (id, email, password_hash, role) VALUES
(1,'demo@foundrx.com',@pw,'admin'),
(2,'alex@example.com',@pw,'member'),
(3,'priya@example.com',@pw,'member'),
(4,'rohan@example.com',@pw,'member'),
(5,'sara@example.com',@pw,'member'),
(6,'kabir@example.com',@pw,'member'),
(7,'meera@example.com',@pw,'member'),
(8,'dev@example.com',@pw,'member'),
(9,'ananya@example.com',@pw,'member'),
(10,'arjun@example.com',@pw,'member');

INSERT INTO profiles (user_id, full_name, headline, college, location, graduation_year, experience, availability, bio, avatar_color, linkedin_url, github_url, onboarding_completed) VALUES
(1,'Garv Chauhan','Product-minded Founder','Chitkara University','Chandigarh',2027,'Student','Part-time','Building tools that help students turn side projects into real companies. Looking for a strong technical co-founder.','#4F46E5','https://linkedin.com','https://github.com',TRUE),
(2,'Alex Rivera','Full-stack Engineer','IIT Delhi','New Delhi',2026,'Fresh Graduate','Full-time','I ship fast with React and Node. Two hackathon wins, one failed startup and lots of lessons learned.','#0EA5E9',NULL,'https://github.com',TRUE),
(3,'Priya Sharma','Product Designer','NID Ahmedabad','Bengaluru',2026,'1-2 years','Part-time','Designer who loves research. I turn messy problems into simple, delightful interfaces.','#EC4899','https://linkedin.com',NULL,TRUE),
(4,'Rohan Mehta','ML Engineer','BITS Pilani','Pune',2025,'1-2 years','Weekends','Working on applied NLP. Interested in AI tools for education and healthcare.','#10B981',NULL,'https://github.com',TRUE),
(5,'Sara Khan','Growth Marketer','SRCC Delhi','Mumbai',2026,'Student','Flexible','Grew a campus newsletter to 20k readers. Obsessed with distribution and storytelling.','#F59E0B','https://linkedin.com',NULL,TRUE),
(6,'Kabir Singh','Business Developer','Chitkara University','Chandigarh',2027,'Student','Part-time','Sales-first founder type. I have run two small D2C brands and know how to close.','#8B5CF6',NULL,NULL,TRUE),
(7,'Meera Iyer','Mobile Developer','VIT Vellore','Chennai',2026,'Fresh Graduate','Full-time','Flutter developer with three apps on the Play Store. Keen on climate and agri tech.','#14B8A6',NULL,'https://github.com',TRUE),
(8,'Dev Patel','Backend & Cloud Engineer','NIT Trichy','Hyderabad',2025,'3-5 years','Weekends','Backend engineer at a fintech by day. Want to build developer tools on the side.','#EF4444','https://linkedin.com','https://github.com',TRUE),
(9,'Ananya Gupta','Data Scientist','IISc Bengaluru','Bengaluru',2026,'Student','Part-time','Researching ML for public health. Looking for a business co-founder for a HealthTech idea.','#6366F1',NULL,'https://github.com',TRUE),
(10,'Arjun Nair','Finance & Operations','IIM Indore','Kochi',2025,'1-2 years','Flexible','Ex-analyst. I like building financial models and making operations run smoothly.','#64748B','https://linkedin.com',NULL,TRUE);

INSERT INTO user_skills (user_id, skill_id) VALUES
(1,14),(1,15),(1,20),(1,12),
(2,1),(2,2),(2,3),(2,4),(2,10),
(3,11),(3,12),(3,13),(3,15),
(4,5),(4,7),(4,8),
(5,20),(5,21),(5,22),
(6,16),(6,17),(6,19),
(7,9),(7,2),(7,11),
(8,4),(8,6),(8,10),(8,3),
(9,5),(9,7),(9,8),
(10,18),(10,19),(10,17);

INSERT INTO user_interests (user_id, interest_id) VALUES
(1,4),(1,2),(1,1),
(2,8),(2,2),(2,1),
(3,4),(3,9),(3,12),
(4,1),(4,4),(4,5),
(5,12),(5,7),(5,4),
(6,7),(6,3),(6,11),
(7,6),(7,11),(7,9),
(8,8),(8,3),(8,2),
(9,5),(9,1),(9,9),
(10,3),(10,2),(10,6);

INSERT INTO user_goals (user_id, goal) VALUES
(1,'Find a technical co-founder'),(1,'Launch an MVP this semester'),
(2,'Join an early-stage startup'),(2,'Build a developer tool'),
(3,'Lead design at a startup'),(4,'Apply ML to real problems'),
(5,'Grow a product from zero'),(6,'Start my own company'),
(7,'Build for climate'),(8,'Ship a side project'),
(9,'Find a business co-founder'),(10,'Join as CFO / ops lead');

-- Startups
INSERT INTO startups (id, founder_id, name, tagline, description, problem, solution, industry, stage, logo_color, website, created_at) VALUES
(1,1,'StudySync','Your study group, organised by AI','StudySync matches students into study groups by course, schedule and learning style, then keeps the group on track with shared goals and smart reminders.','Students waste hours finding the right study partners and most groups fall apart within two weeks.','AI-based matching plus lightweight accountability tools that keep groups active through the semester.','EdTech','MVP','#4F46E5','https://example.com',DATE_SUB(NOW(), INTERVAL 30 DAY)),
(2,8,'Shipyard','Preview environments for every pull request','Shipyard spins up a full preview environment for each pull request so reviewers can click through changes before they merge.','Reviewing UI and backend changes from a diff alone is slow and error-prone.','One-click ephemeral environments built from your existing Docker setup.','Developer Tools','Prototype','#EF4444',NULL,DATE_SUB(NOW(), INTERVAL 20 DAY)),
(3,9,'PulseCheck','Early warnings for community health workers','PulseCheck gives community health workers a simple mobile tool that flags high-risk patients early using lightweight ML models.','Health workers in rural areas lack decision support and catch risks too late.','An offline-first app with risk scoring tuned for low-resource settings.','HealthTech','Idea','#6366F1',NULL,DATE_SUB(NOW(), INTERVAL 12 DAY)),
(4,7,'GreenRoute','Lower-carbon delivery routes for small shops','GreenRoute helps local shops plan delivery routes that save fuel and time, and reports the carbon they avoid.','Small businesses overspend on fuel and have no visibility into their emissions.','Route optimisation with a simple carbon dashboard, priced for small shops.','Climate','Prototype','#14B8A6',NULL,DATE_SUB(NOW(), INTERVAL 8 DAY)),
(5,6,'KiranaPay','Credit and payments for neighbourhood stores','KiranaPay lets neighbourhood stores track customer credit, send payment reminders on WhatsApp and accept UPI in one place.','Store owners track lakhs of rupees of informal credit in paper notebooks.','A simple ledger app with automated reminders and UPI collection.','Fintech','Launched','#8B5CF6','https://example.com',DATE_SUB(NOW(), INTERVAL 45 DAY));

INSERT INTO startup_skills (startup_id, skill_id) VALUES
(1,1),(1,4),(1,7),(1,11),
(2,4),(2,10),(2,3),(2,20),
(3,7),(3,9),(3,17),(3,15),
(4,9),(4,5),(4,16),
(5,2),(5,16),(5,21),(5,18);

INSERT INTO startup_positions (startup_id, title) VALUES
(1,'Technical Co-founder (CTO)'),(1,'Product Designer'),
(2,'Developer Advocate'),(2,'Frontend Engineer'),
(3,'Business Co-founder'),(3,'Mobile Developer'),
(4,'Sales Lead'),(4,'Data Engineer'),
(5,'Growth Marketer'),(5,'Android Developer');

-- Teams: every founder is an active member of their own startup
INSERT INTO startup_members (startup_id, user_id, role, status, invited_by) VALUES
(1,1,'Founder','active',NULL),
(1,3,'Product Designer','active',1),
(1,2,'CTO','invited',1),
(2,8,'Founder','active',NULL),
(3,9,'Founder','active',NULL),
(4,7,'Founder','active',NULL),
(4,10,'Operations Lead','active',7),
(5,6,'Founder','active',NULL),
(5,5,'Growth Lead','active',6);

-- Applications
INSERT INTO applications (startup_id, applicant_id, position, message, availability, status, created_at) VALUES
(1,4,'Technical Co-founder (CTO)','I have built NLP tools for education and would love to own the matching engine at StudySync.','Weekends','pending',DATE_SUB(NOW(), INTERVAL 3 DAY)),
(1,7,'Technical Co-founder (CTO)','I can build the mobile app end to end and help with the backend.','Full-time','pending',DATE_SUB(NOW(), INTERVAL 1 DAY)),
(2,1,'Developer Advocate','I run a developer community on campus and can drive early adoption for Shipyard.','Part-time','pending',DATE_SUB(NOW(), INTERVAL 5 DAY)),
(5,1,'Growth Marketer','I have grown two student communities and would like to help KiranaPay reach more stores.','Part-time','accepted',DATE_SUB(NOW(), INTERVAL 15 DAY)),
(3,1,'Business Co-founder','HealthTech is close to my heart, and I can lead partnerships with NGOs.','Part-time','rejected',DATE_SUB(NOW(), INTERVAL 9 DAY));

-- Demo user (1) was accepted into KiranaPay, so they are on that team
INSERT INTO startup_members (startup_id, user_id, role, status, invited_by) VALUES (5,1,'Growth Marketer','active',6);

-- Connections (user_low < user_high)
INSERT INTO connections (user_low, user_high, requested_by, note, status, created_at) VALUES
(1,2,1,NULL,'accepted',DATE_SUB(NOW(), INTERVAL 25 DAY)),
(1,3,3,NULL,'accepted',DATE_SUB(NOW(), INTERVAL 22 DAY)),
(1,6,6,NULL,'accepted',DATE_SUB(NOW(), INTERVAL 18 DAY)),
(1,8,1,NULL,'accepted',DATE_SUB(NOW(), INTERVAL 10 DAY)),
(1,4,4,'Hi Garv! I saw StudySync and I have been working on NLP for study tools. Would love to chat about the matching engine.','pending',DATE_SUB(NOW(), INTERVAL 2 DAY)),
(1,9,9,'We both care about HealthTech and EdTech. I would love to compare notes on validating ideas with real users.','pending',DATE_SUB(NOW(), INTERVAL 1 DAY)),
(1,5,1,NULL,'pending',DATE_SUB(NOW(), INTERVAL 4 DAY)),
(2,8,2,NULL,'accepted',DATE_SUB(NOW(), INTERVAL 14 DAY)),
(3,5,3,NULL,'accepted',DATE_SUB(NOW(), INTERVAL 11 DAY));

-- Projects
INSERT INTO projects (id, owner_id, startup_id, name, description, status, start_date, due_date) VALUES
(1,1,1,'StudySync MVP','Build and launch the first version of StudySync to 200 students on campus.','In Progress',DATE_SUB(CURDATE(), INTERVAL 21 DAY),DATE_ADD(CURDATE(), INTERVAL 35 DAY)),
(2,1,1,'Campus Launch Campaign','Plan and run the launch across three colleges.','Planning',DATE_ADD(CURDATE(), INTERVAL 7 DAY),DATE_ADD(CURDATE(), INTERVAL 60 DAY)),
(3,6,5,'Merchant Onboarding v2','Cut store onboarding time from 15 minutes to 3.','In Progress',DATE_SUB(CURDATE(), INTERVAL 10 DAY),DATE_ADD(CURDATE(), INTERVAL 20 DAY)),
(4,1,NULL,'Personal Portfolio Site','A personal site to show my projects to investors and recruiters.','Completed',DATE_SUB(CURDATE(), INTERVAL 40 DAY),DATE_SUB(CURDATE(), INTERVAL 5 DAY));

INSERT INTO milestones (project_id, title, description, due_date, priority, status, assignee_id, created_by) VALUES
(1,'User interviews (20 students)','Validate the main pain points before building.',DATE_SUB(CURDATE(), INTERVAL 14 DAY),'High','Completed',1,1),
(1,'Design onboarding flow','Wireframes and high-fidelity screens in Figma.',DATE_SUB(CURDATE(), INTERVAL 5 DAY),'High','Completed',3,1),
(1,'Build matching algorithm v1','Match by course, schedule and learning style.',DATE_ADD(CURDATE(), INTERVAL 6 DAY),'High','In Progress',1,1),
(1,'Group chat and reminders','Basic chat plus scheduled study reminders.',DATE_ADD(CURDATE(), INTERVAL 18 DAY),'Medium','Not Started',NULL,1),
(1,'Beta launch to 50 students','Closed beta with two departments.',DATE_ADD(CURDATE(), INTERVAL 30 DAY),'Medium','Not Started',1,1),
(2,'Ambassador programme','Recruit one ambassador per college.',DATE_ADD(CURDATE(), INTERVAL 14 DAY),'Medium','Not Started',1,1),
(2,'Launch video','60-second product video for Instagram.',DATE_ADD(CURDATE(), INTERVAL 25 DAY),'Low','Not Started',NULL,1),
(3,'Simplify KYC form','Reduce fields from 14 to 6.',DATE_ADD(CURDATE(), INTERVAL 3 DAY),'High','In Progress',6,6),
(3,'WhatsApp onboarding bot','Let stores sign up over WhatsApp.',DATE_ADD(CURDATE(), INTERVAL 15 DAY),'Medium','Not Started',1,6),
(4,'Write case studies','Three detailed project write-ups.',DATE_SUB(CURDATE(), INTERVAL 12 DAY),'Medium','Completed',1,1),
(4,'Deploy site','Deploy to Vercel with a custom domain.',DATE_SUB(CURDATE(), INTERVAL 6 DAY),'Low','Completed',1,1);

-- Notifications for the demo user
INSERT INTO notifications (user_id, actor_id, type, message, link, is_read, created_at) VALUES
(1,9,'connection_request','Ananya Gupta sent you a connection request.','/connections',FALSE,DATE_SUB(NOW(), INTERVAL 1 DAY)),
(1,7,'application_received','Meera Iyer applied to StudySync as Technical Co-founder (CTO).','/applications?tab=received',FALSE,DATE_SUB(NOW(), INTERVAL 1 DAY)),
(1,4,'connection_request','Rohan Mehta sent you a connection request.','/connections',FALSE,DATE_SUB(NOW(), INTERVAL 2 DAY)),
(1,4,'application_received','Rohan Mehta applied to StudySync as Technical Co-founder (CTO).','/applications?tab=received',TRUE,DATE_SUB(NOW(), INTERVAL 3 DAY)),
(1,3,'milestone_completed','Priya Sharma completed "Design onboarding flow".','/projects/1',TRUE,DATE_SUB(NOW(), INTERVAL 5 DAY)),
(1,9,'application_update','Your application to PulseCheck was not accepted this time.','/applications',TRUE,DATE_SUB(NOW(), INTERVAL 8 DAY)),
(1,6,'application_update','Your application to KiranaPay was accepted. Welcome to the team!','/team',TRUE,DATE_SUB(NOW(), INTERVAL 14 DAY));

-- Messages
INSERT INTO messages (sender_id, recipient_id, body, read_at, created_at) VALUES
(2,1,'Hey Garv! Saw the StudySync listing. The matching idea is really interesting.',NOW(),DATE_SUB(NOW(), INTERVAL 2 DAY)),
(1,2,'Thanks Alex! I sent you a team invite as CTO. Want to jump on a call this week?',NOW(),DATE_SUB(NOW(), INTERVAL 2 DAY)),
(2,1,'Sure, Thursday evening works for me. I will look at the repo before then.',NULL,DATE_SUB(NOW(), INTERVAL 3 HOUR)),
(3,1,'Uploaded the final onboarding screens to Figma. Let me know what you think!',NOW(),DATE_SUB(NOW(), INTERVAL 6 HOUR)),
(1,3,'Looks great. The progress indicator is a nice touch.',NOW(),DATE_SUB(NOW(), INTERVAL 5 HOUR)),
(6,1,'Welcome to KiranaPay! First growth sync is on Monday.',NOW(),DATE_SUB(NOW(), INTERVAL 13 DAY));

-- Saved items for the demo user
INSERT INTO saved_builders (user_id, builder_id) VALUES (1,7),(1,10);
INSERT INTO saved_startups (user_id, startup_id) VALUES (1,2),(1,4);
