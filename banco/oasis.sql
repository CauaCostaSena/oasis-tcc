-- Oásis: cria o banco "oasis" com todas as tabelas, sem nenhum dado.
-- Execute uma única vez, em um MySQL 8 que ainda não tenha o banco "oasis" preenchido.
-- Gerado a partir de prisma/migrations; atualize este arquivo quando entrar migration nova.

CREATE DATABASE IF NOT EXISTS `oasis` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `oasis`;


-- ===== 20261102234734_init =====
-- CreateTable
CREATE TABLE `Plano` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nome` VARCHAR(191) NOT NULL,
    `limiteBuscasMes` INTEGER NOT NULL,
    `limiteFavoritos` INTEGER NOT NULL,

    UNIQUE INDEX `Plano_nome_key`(`nome`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Empresa` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nome` VARCHAR(191) NOT NULL,
    `cnpj` VARCHAR(191) NOT NULL,
    `email` VARCHAR(191) NOT NULL,
    `senhaHash` VARCHAR(191) NOT NULL,
    `planoId` INTEGER NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `Empresa_cnpj_key`(`cnpj`),
    UNIQUE INDEX `Empresa_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Favorito` (
    `empresaId` INTEGER NOT NULL,
    `githubLogin` VARCHAR(191) NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`empresaId`, `githubLogin`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Avaliacao` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `empresaId` INTEGER NOT NULL,
    `githubLogin` VARCHAR(191) NOT NULL,
    `nota` INTEGER NULL,
    `texto` TEXT NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Avaliacao_empresaId_githubLogin_idx`(`empresaId`, `githubLogin`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Busca` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `empresaId` INTEGER NOT NULL,
    `linguagem` VARCHAR(191) NULL,
    `localizacao` VARCHAR(191) NULL,
    `filtros` JSON NULL,
    `total` INTEGER NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Busca_empresaId_criadoEm_idx`(`empresaId`, `criadoEm`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PerfilCache` (
    `githubLogin` VARCHAR(191) NOT NULL,
    `dados` JSON NOT NULL,
    `atualizadoEm` DATETIME(3) NOT NULL,

    PRIMARY KEY (`githubLogin`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Empresa` ADD CONSTRAINT `Empresa_planoId_fkey` FOREIGN KEY (`planoId`) REFERENCES `Plano`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Favorito` ADD CONSTRAINT `Favorito_empresaId_fkey` FOREIGN KEY (`empresaId`) REFERENCES `Empresa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Avaliacao` ADD CONSTRAINT `Avaliacao_empresaId_fkey` FOREIGN KEY (`empresaId`) REFERENCES `Empresa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Busca` ADD CONSTRAINT `Busca_empresaId_fkey` FOREIGN KEY (`empresaId`) REFERENCES `Empresa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;



-- ===== 20261103000000_busca_chave =====
-- AlterTable
ALTER TABLE `Busca` ADD COLUMN `chave` VARCHAR(191) NULL;

-- CreateIndex
CREATE UNIQUE INDEX `Busca_chave_key` ON `Busca`(`chave`);



-- ===== 20261103120000_recrutadores =====
-- AlterTable
ALTER TABLE `Plano` ADD COLUMN `limiteRecrutadores` INTEGER NOT NULL DEFAULT 2;

-- AlterTable
ALTER TABLE `Avaliacao` ADD COLUMN `recrutadorId` INTEGER NULL;

-- CreateTable
CREATE TABLE `Recrutador` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `empresaId` INTEGER NOT NULL,
    `nome` VARCHAR(191) NOT NULL,
    `pinHash` VARCHAR(191) NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Recrutador_empresaId_idx`(`empresaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Recrutador` ADD CONSTRAINT `Recrutador_empresaId_fkey` FOREIGN KEY (`empresaId`) REFERENCES `Empresa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Avaliacao` ADD CONSTRAINT `Avaliacao_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;



-- ===== 20261114230659_pastas =====
-- AlterTable
ALTER TABLE `Favorito` ADD COLUMN `pastaId` INTEGER NULL;

-- CreateTable
CREATE TABLE `Pasta` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `empresaId` INTEGER NOT NULL,
    `nome` VARCHAR(191) NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Pasta_empresaId_idx`(`empresaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Pasta` ADD CONSTRAINT `Pasta_empresaId_fkey` FOREIGN KEY (`empresaId`) REFERENCES `Empresa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Favorito` ADD CONSTRAINT `Favorito_pastaId_fkey` FOREIGN KEY (`pastaId`) REFERENCES `Pasta`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;



-- ===== 20261115014841_funcoes_empresariais =====
-- AlterTable
ALTER TABLE `Avaliacao` ADD COLUMN `privada` BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE `Favorito` ADD COLUMN `recrutadorId` INTEGER NULL;

-- AlterTable
ALTER TABLE `Plano` ADD COLUMN `limiteComparar` INTEGER NOT NULL DEFAULT 2;

-- AlterTable
ALTER TABLE `Recrutador` ADD COLUMN `notificacoesVistasEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);

-- CreateTable
CREATE TABLE `FiltroSalvo` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `recrutadorId` INTEGER NOT NULL,
    `nome` VARCHAR(191) NOT NULL,
    `filtros` JSON NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `FiltroSalvo_recrutadorId_idx`(`recrutadorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Notificacao` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `empresaId` INTEGER NOT NULL,
    `autorId` INTEGER NULL,
    `texto` VARCHAR(191) NOT NULL,
    `link` VARCHAR(191) NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Notificacao_empresaId_criadoEm_idx`(`empresaId`, `criadoEm`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Comparacao` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `empresaId` INTEGER NOT NULL,
    `recrutadorId` INTEGER NULL,
    `titulo` VARCHAR(191) NOT NULL,
    `metricas` JSON NOT NULL,
    `dados` JSON NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Comparacao_empresaId_criadoEm_idx`(`empresaId`, `criadoEm`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ComentarioComparacao` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `comparacaoId` INTEGER NOT NULL,
    `recrutadorId` INTEGER NULL,
    `texto` TEXT NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `ComentarioComparacao_comparacaoId_idx`(`comparacaoId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `FiltroSalvo` ADD CONSTRAINT `FiltroSalvo_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Notificacao` ADD CONSTRAINT `Notificacao_empresaId_fkey` FOREIGN KEY (`empresaId`) REFERENCES `Empresa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Notificacao` ADD CONSTRAINT `Notificacao_autorId_fkey` FOREIGN KEY (`autorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Comparacao` ADD CONSTRAINT `Comparacao_empresaId_fkey` FOREIGN KEY (`empresaId`) REFERENCES `Empresa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Comparacao` ADD CONSTRAINT `Comparacao_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ComentarioComparacao` ADD CONSTRAINT `ComentarioComparacao_comparacaoId_fkey` FOREIGN KEY (`comparacaoId`) REFERENCES `Comparacao`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ComentarioComparacao` ADD CONSTRAINT `ComentarioComparacao_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Favorito` ADD CONSTRAINT `Favorito_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;



-- ===== 20261115015406_comparacao_logins =====
/*
  Warnings:

  - Added the required column `logins` to the `Comparacao` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `Comparacao` ADD COLUMN `logins` VARCHAR(191) NOT NULL;



-- ===== Controle do Prisma: marca as migrations acima como já aplicadas =====
CREATE TABLE `_prisma_migrations` (
  `id` varchar(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `checksum` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `finished_at` datetime(3) DEFAULT NULL,
  `migration_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `logs` text COLLATE utf8mb4_unicode_ci,
  `rolled_back_at` datetime(3) DEFAULT NULL,
  `started_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `applied_steps_count` int unsigned NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT INTO `_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `rolled_back_at`, `started_at`, `applied_steps_count`) VALUES ('0739f2ad-64bb-4416-bb7b-57781f0171a4','8e5eabc30d54e20d1f37701baf515b0f9977b1db6b971fde35a57b28030e18cf','2026-11-29 15:38:43.695','20261102234734_init',NULL,NULL,'2026-11-29 15:38:43.403',1),('09107ae5-c4d2-4751-a237-a7f7a0edd93b','f8400a2fa07cbf01672b09bb337f2b7d236f15601ab7ada09322df52bc084f3f','2026-11-29 15:38:44.711','20261115015406_comparacao_logins',NULL,NULL,'2026-11-29 15:38:44.663',1),('18a8c58a-c3a7-4555-8dff-ca0dde999694','56493432b97a404367dedfaf6b72eb90e6893740937a97a122064b9957b241da','2026-11-29 15:38:43.748','20261103000000_busca_chave',NULL,NULL,'2026-11-29 15:38:43.697',1),('61e2e5d4-2450-44ac-82af-9b244b67fe91','7be531e2e6731a5b6769b2ef55291efe18199dd7ec72e6862060982e0669be92','2026-11-29 15:38:44.063','20261114230659_pastas',NULL,NULL,'2026-11-29 15:38:43.932',1),('87d01fa5-2e9a-4277-b92e-070fd6d6bbb4','b71658cbc84ce93a563aef2b666e68e687d03d5c0b07166a504a076bcd81e990','2026-11-29 15:38:43.930','20261103120000_recrutadores',NULL,NULL,'2026-11-29 15:38:43.750',1),('ce356f24-c022-4d67-b45f-0b6e60208aa9','7cb17a07bbfae38ee14dda06bdaeeb3dbf6a6845b8827d34e47fb807cce42029','2026-11-29 15:38:44.659','20261115014841_funcoes_empresariais',NULL,NULL,'2026-11-29 15:38:44.065',1);
