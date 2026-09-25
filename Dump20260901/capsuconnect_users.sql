-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: capsuconnect
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(100) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `first_name` varchar(100) NOT NULL,
  `last_name` varchar(100) NOT NULL,
  `role` enum('admin','staff','faculty','student','interviewer','applicant') NOT NULL DEFAULT 'student',
  `campus` varchar(255) DEFAULT NULL,
  `department` varchar(255) DEFAULT NULL,
  `course` varchar(255) DEFAULT NULL,
  `year_level` varchar(50) DEFAULT NULL,
  `section` varchar(100) DEFAULT NULL,
  `student_id` varchar(100) DEFAULT NULL,
  `account_status` enum('pending','active','rejected','suspended','archived') NOT NULL DEFAULT 'pending',
  `email_verified` tinyint(1) NOT NULL DEFAULT '0',
  `avatar` varchar(500) DEFAULT NULL,
  `is_online` tinyint(1) NOT NULL DEFAULT '0',
  `last_seen` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `username` (`username`),
  UNIQUE KEY `email` (`email`),
  KEY `idx_users_online` (`is_online`)
) ENGINE=InnoDB AUTO_INCREMENT=22 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'admin','admin@capsu.edu.ph','$2b$10$q.M2peMdqtu37.IlXDaB8uIs3OYJktA4I9i3eZBoluxZR0BecAlgC','CAPSU','Administrator','admin','Main Campus','Administration',NULL,NULL,NULL,NULL,'active',1,NULL,0,'2026-08-31 17:37:28','2026-08-11 17:19:14','2026-08-31 17:37:28'),(2,'interviewer','interviewer@capsu.edu.ph','CHANGE_THIS_PASSWORD','John','Interviewer','interviewer',NULL,NULL,NULL,NULL,NULL,NULL,'suspended',0,NULL,0,NULL,'2026-08-11 17:19:14','2026-08-17 21:46:31'),(3,'applicant','applicant@capsu.edu.ph','CHANGE_THIS_PASSWORD','Jane','Applicant','applicant',NULL,NULL,NULL,NULL,NULL,NULL,'suspended',0,NULL,0,NULL,'2026-08-11 17:19:14','2026-08-17 21:46:33'),(7,'student001','student001@student.capsu.edu.ph','$2b$10$chtxkEuDXrWuwSAEyhq0fub6pjHBj4QzwEx15VmGlF16BCu/d.NZO','Richard','Bultron Jr.','student','Main Campus','College of Computer Studies','BS Information Technology','1st Year','Section A','STU-0001','active',1,NULL,0,'2026-08-31 15:47:25','2026-08-16 22:46:09','2026-08-31 15:47:25'),(8,'asdsadas','dasdas@msail.com','$2b$10$l6vhrpu41yIxSR88RGdb3OYL8gZW8UcgLmtYv1IdqZ6j6B/.qAZn2','dasad','dasd','student','asda','dasda','dasdas','asasdsad','dasdas','dasdd','suspended',0,NULL,0,NULL,'2026-08-18 23:38:07','2026-08-18 23:38:27'),(9,'aasda','dasds','$2b$12$q2NsTKB76O48HWNxQWbAduF32jhwSNWWD0nrnWnUAoSFyxl32jEJW','dasdsa','dasda','faculty','dasda','dasdsa','dasdas','ddasda','dad','dasdas','active',0,NULL,1,'2026-08-25 23:51:34','2026-08-18 23:38:52','2026-08-25 23:51:34'),(10,'fah','dasdwwas@msail.com','$2b$10$SAvTGshmyVEj2pwL3nhKmO9C1wuSHTGZpHlaOGjjY79pCRzy8sGKy','gh','hh','student','capsu','bsit','bsit','2','1','11111','active',0,NULL,0,NULL,'2026-08-19 04:51:05','2026-08-19 04:51:05'),(11,'student_1787690462471','bultron.richardjr@student.capsu.edu.ph','$2b$12$Vfc7CwQyvvQqlS2Vk1CebO.QoJhjdZGqT1Fd0mVMXmrsUkQarF1Qa','RIchard','Bultron','student','','','','','','002','active',0,NULL,1,'2026-08-31 19:48:45','2026-08-25 20:41:02','2026-08-31 19:48:45'),(12,'student_1787694994353','bultronjung21@gmail.com','$2b$12$4vAbk7kfYxA7yagseHg/9uoCLBzsG7vQcZDPuld4x.Xemv.Bg9xky','aaa','aaaa','student','Mambusao Satellite College',NULL,'BSCS','1st Year','Section C','1231','rejected',0,NULL,0,NULL,'2026-08-25 21:56:34','2026-08-25 21:56:48'),(13,'faculty','faculty@mail.com','$2b$12$f3dGzFhfJiEBpDzSdD2ytOztuyKD3FMjRfLVbgQABhjzcYNK5uGlC','A','A','faculty','Main Campus',NULL,NULL,NULL,NULL,'F1','active',0,NULL,1,'2026-08-31 20:37:10','2026-08-29 21:05:20','2026-08-31 20:37:10'),(14,'Prof.Jelly.Paredes','jelly_paredes@gmail.com','$2b$12$pRSgpp0FkZuqvrZugn5L8OMk4llRakIyNI/FRbLp4TF9wFA4Ondvu','Jelly','Paredes','faculty','Mambusao Satellite College','BSCS',NULL,NULL,NULL,'F001','active',0,NULL,0,NULL,'2026-08-30 15:27:01','2026-08-30 15:27:01'),(15,'Prof.olga.llanera','olga_llanera@gmail.com','$2b$12$iKghibVkSPQTfXdkuODX0.Z7ahEbNJ/r7xK5TjxfQba7Ouh0xNrqW','Olga','Llanera','faculty','Mambusao Satellite College','BSCS',NULL,NULL,NULL,'F002','active',0,NULL,0,NULL,'2026-08-30 15:29:36','2026-08-30 15:29:36'),(16,'Prof.cherryjoy.palomar','cherryjoy_palomar','$2b$12$.1JvwEJ.1ECC/SH8surLaOoBDzQOvpbXi6sNnPFzcNLKLkSgfimzS','Cherry Joy','Palomar','faculty','Mambusao Satellite College','BSCS',NULL,NULL,NULL,'F003','active',0,NULL,0,NULL,'2026-08-30 15:32:58','2026-08-30 15:32:58'),(17,'richard.bultron','richard_bultron@gmail.com','$2b$12$CVav5wnwWYi2FHev7xcn8uTx5Eikbwk7PM5N9zIXjvO.AjseMEa1q','Richard','Bultron','student','Mambusao Satellite College','BSCS','BSCS','4','A','S001','active',0,NULL,1,'2026-08-31 17:02:46','2026-08-30 15:35:20','2026-08-31 17:02:46'),(18,'Gwenmark.Crespo','gwenmark_crespo@gmail.com','$2b$12$nU6EI1s71i3E/4wdeuwu8.fij/b2bhib6gImAePf0qwcKYDyRLRqu','Gwen Mark','Crespo','student','Main Campus','BSCS','BSCS','4','A','S002','active',0,NULL,0,NULL,'2026-08-30 15:37:14','2026-08-30 15:37:14'),(19,'James.anora','james_anora@gmail.com','$2b$12$0mFQJSbWNi3MViJMJ2CGduFhyEHe2iEJIvr6uwnQqAUA5jnjPQ3V2','James','Anora','student','Main Campus','BSOA','BSOA','4','A','S003','active',0,NULL,0,NULL,'2026-08-30 15:39:11','2026-08-30 15:39:11'),(20,'carmela.sangrones','carmela_sangrones@gmail.com','$2b$12$ZgCUwSj4Dn20DQ3URpE.6OiiGoPrCQsJWvQCQPu6jpxp82xUXTQAO','Carmela','Sangrones','student','Main Campus','BSFT','BSFT','4','A','S004','active',0,NULL,0,NULL,'2026-08-30 15:40:30','2026-08-30 15:40:30'),(21,'Bren.conte','bren_conte@gmail.com','$2b$12$iJparXFDhopsEw/OnL.KEOn.PdOf91SPkT1VIpXxLmig6NjAxzW.i','Bren','Conte','student','Main Campus','BAEL','BAEL','4','A','S005','active',0,NULL,0,NULL,'2026-08-30 15:42:02','2026-08-30 15:42:02');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-09-01  5:30:21
