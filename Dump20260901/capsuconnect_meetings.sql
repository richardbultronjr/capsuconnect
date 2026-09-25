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
-- Table structure for table `meetings`
--

DROP TABLE IF EXISTS `meetings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `meetings` (
  `id` int NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `description` text,
  `host_id` int NOT NULL,
  `meeting_type` enum('interview','class','faculty','group','other') DEFAULT 'interview',
  `start_time` datetime NOT NULL,
  `end_time` datetime NOT NULL,
  `status` enum('pending','approved','ongoing','completed','cancelled') NOT NULL DEFAULT 'pending',
  `room_id` varchar(150) DEFAULT NULL,
  `scheduled_at` datetime DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `host_id` (`host_id`),
  CONSTRAINT `meetings_ibfk_1` FOREIGN KEY (`host_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `meetings`
--

LOCK TABLES `meetings` WRITE;
/*!40000 ALTER TABLE `meetings` DISABLE KEYS */;
INSERT INTO `meetings` VALUES (1,'a','aa',1,'class','2026-08-19 08:48:00','2026-08-19 08:51:00','cancelled','A407D2D6AB','2026-08-19 08:48:00','2026-08-19 00:48:29'),(2,'asadfsad','sfaafa',1,'class','2026-08-19 12:07:00','2026-10-03 16:07:00','cancelled','A51EAAE3BA','2026-08-19 12:07:00','2026-08-19 04:07:30'),(3,'a','',1,'other','2026-08-26 06:52:00','2026-08-26 09:56:00','cancelled','B00D0CD7B8','2026-08-26 06:52:00','2026-08-25 21:52:41'),(4,'asadfsad','qdsa',1,'other','2026-08-26 09:03:00','2026-08-26 14:04:00','cancelled','D5A09D5419','2026-08-26 09:03:00','2026-08-26 00:04:16'),(5,'asadfsad','wdasdadas',1,'class','2026-08-26 08:16:00','2026-08-26 20:16:00','cancelled','AC037F5F3F','2026-08-26 08:16:00','2026-08-26 00:16:53'),(6,'test','sfadsa',1,'class','2026-08-26 10:18:00','2026-08-26 22:18:00','completed','26QS9ZD7','2026-08-26 10:18:00','2026-08-26 02:18:06'),(7,'a','ed',1,'class','2026-08-26 10:47:00','2026-08-30 05:27:29','completed','NY2F29RZ','2026-08-26 10:47:00','2026-08-26 02:47:41'),(8,'Meeting','D',1,'class','2026-08-30 10:32:00','2026-08-30 11:08:23','completed','VML2U6MK','2026-08-30 10:32:00','2026-08-30 02:32:21'),(9,'test','d',1,'class','2026-08-30 13:54:00','2026-08-30 20:57:42','completed','5CZEP4CK','2026-08-30 13:54:00','2026-08-30 05:54:19'),(10,'A1','1',1,'class','2026-08-30 20:57:00','2026-08-31 20:57:00','cancelled','CAPSU-E83597EDB7F9D116','2026-08-30 20:57:00','2026-08-30 12:58:05'),(11,'a','a',1,'class','2026-08-30 22:29:00','2026-08-31 10:29:00','cancelled','8YAN373P','2026-08-30 22:29:00','2026-08-30 14:29:50'),(12,'a','a',1,'class','2026-08-30 22:50:00','2026-09-01 00:43:02','completed','Z59A2WF4','2026-08-30 22:50:00','2026-08-30 14:50:28'),(13,'TEST','test',1,'class','2026-09-01 00:43:00','2026-09-02 12:43:00','ongoing','HM8V3K9T','2026-09-01 00:43:00','2026-08-31 16:43:25');
/*!40000 ALTER TABLE `meetings` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-09-01  5:30:20
