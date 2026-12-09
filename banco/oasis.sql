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
ALTER TABLE `favorito` ADD COLUMN `pastaId` INTEGER NULL;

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
ALTER TABLE `avaliacao` ADD COLUMN `privada` BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE `favorito` ADD COLUMN `recrutadorId` INTEGER NULL;

-- AlterTable
ALTER TABLE `plano` ADD COLUMN `limiteComparar` INTEGER NOT NULL DEFAULT 2;

-- AlterTable
ALTER TABLE `recrutador` ADD COLUMN `notificacoesVistasEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3);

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
ALTER TABLE `comparacao` ADD COLUMN `logins` VARCHAR(191) NOT NULL;

-- ===== 20261201215219_portfolios_contatos_atributos =====
-- AlterTable
ALTER TABLE `busca` ADD COLUMN `recrutadorId` INTEGER NULL;

-- AlterTable
ALTER TABLE `pasta` ADD COLUMN `criadorId` INTEGER NULL,
    ADD COLUMN `todos` BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE `PastaMembro` (
    `pastaId` INTEGER NOT NULL,
    `recrutadorId` INTEGER NOT NULL,

    PRIMARY KEY (`pastaId`, `recrutadorId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Portfolio` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `pastaId` INTEGER NOT NULL,
    `nome` VARCHAR(191) NOT NULL,
    `cor` VARCHAR(191) NOT NULL,
    `criadorId` INTEGER NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Portfolio_pastaId_idx`(`pastaId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PortfolioCandidato` (
    `portfolioId` INTEGER NOT NULL,
    `githubLogin` VARCHAR(191) NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    PRIMARY KEY (`portfolioId`, `githubLogin`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `NotaPortfolio` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `portfolioId` INTEGER NOT NULL,
    `githubLogin` VARCHAR(191) NULL,
    `tipo` VARCHAR(191) NOT NULL,
    `texto` TEXT NOT NULL,
    `recrutadorId` INTEGER NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `NotaPortfolio_portfolioId_idx`(`portfolioId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Contato` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `empresaId` INTEGER NOT NULL,
    `recrutadorId` INTEGER NULL,
    `portfolioId` INTEGER NULL,
    `githubLogin` VARCHAR(191) NOT NULL,
    `canal` VARCHAR(191) NOT NULL,
    `resultado` VARCHAR(191) NOT NULL,
    `observacao` TEXT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `atualizadoEm` DATETIME(3) NOT NULL,

    INDEX `Contato_empresaId_criadoEm_idx`(`empresaId`, `criadoEm`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ContatoCandidato` (
    `empresaId` INTEGER NOT NULL,
    `githubLogin` VARCHAR(191) NOT NULL,
    `telefone` VARCHAR(191) NULL,
    `linkedin` VARCHAR(191) NULL,
    `outro` VARCHAR(191) NULL,
    `atualizadoEm` DATETIME(3) NOT NULL,

    PRIMARY KEY (`empresaId`, `githubLogin`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Atributo` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `recrutadorId` INTEGER NOT NULL,
    `nome` VARCHAR(191) NOT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Atributo_recrutadorId_idx`(`recrutadorId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `MarcaAtributo` (
    `atributoId` INTEGER NOT NULL,
    `githubLogin` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`atributoId`, `githubLogin`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Pasta` ADD CONSTRAINT `Pasta_criadorId_fkey` FOREIGN KEY (`criadorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PastaMembro` ADD CONSTRAINT `PastaMembro_pastaId_fkey` FOREIGN KEY (`pastaId`) REFERENCES `Pasta`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PastaMembro` ADD CONSTRAINT `PastaMembro_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Portfolio` ADD CONSTRAINT `Portfolio_pastaId_fkey` FOREIGN KEY (`pastaId`) REFERENCES `Pasta`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Portfolio` ADD CONSTRAINT `Portfolio_criadorId_fkey` FOREIGN KEY (`criadorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PortfolioCandidato` ADD CONSTRAINT `PortfolioCandidato_portfolioId_fkey` FOREIGN KEY (`portfolioId`) REFERENCES `Portfolio`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NotaPortfolio` ADD CONSTRAINT `NotaPortfolio_portfolioId_fkey` FOREIGN KEY (`portfolioId`) REFERENCES `Portfolio`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `NotaPortfolio` ADD CONSTRAINT `NotaPortfolio_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Contato` ADD CONSTRAINT `Contato_empresaId_fkey` FOREIGN KEY (`empresaId`) REFERENCES `Empresa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Contato` ADD CONSTRAINT `Contato_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Contato` ADD CONSTRAINT `Contato_portfolioId_fkey` FOREIGN KEY (`portfolioId`) REFERENCES `Portfolio`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ContatoCandidato` ADD CONSTRAINT `ContatoCandidato_empresaId_fkey` FOREIGN KEY (`empresaId`) REFERENCES `Empresa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Atributo` ADD CONSTRAINT `Atributo_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `MarcaAtributo` ADD CONSTRAINT `MarcaAtributo_atributoId_fkey` FOREIGN KEY (`atributoId`) REFERENCES `Atributo`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Busca` ADD CONSTRAINT `Busca_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- ===== 20261202002256_foto_avisos_contato_alterado =====
-- AlterTable
ALTER TABLE `contato` ADD COLUMN `alteradoPorId` INTEGER NULL;

-- AlterTable
ALTER TABLE `recrutador` ADD COLUMN `avisos` BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN `fotoEm` DATETIME(3) NULL;

-- CreateTable
CREATE TABLE `FotoRecrutador` (
    `recrutadorId` INTEGER NOT NULL,
    `dados` MEDIUMTEXT NOT NULL,

    PRIMARY KEY (`recrutadorId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Contato` ADD CONSTRAINT `Contato_alteradoPorId_fkey` FOREIGN KEY (`alteradoPorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FotoRecrutador` ADD CONSTRAINT `FotoRecrutador_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- ===== 20261203173335_favorito_varias_pastas =====
-- CreateTable
CREATE TABLE `FavoritoPasta` (
    `empresaId` INTEGER NOT NULL,
    `githubLogin` VARCHAR(191) NOT NULL,
    `pastaId` INTEGER NOT NULL,
    `recrutadorId` INTEGER NULL,
    `remocaoId` INTEGER NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `FavoritoPasta_empresaId_githubLogin_idx`(`empresaId`, `githubLogin`),
    PRIMARY KEY (`pastaId`, `empresaId`, `githubLogin`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RemocaoFavorito` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `empresaId` INTEGER NOT NULL,
    `githubLogin` VARCHAR(191) NOT NULL,
    `recrutadorId` INTEGER NULL,
    `motivo` VARCHAR(191) NOT NULL,
    `texto` TEXT NULL,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `RemocaoFavorito_empresaId_githubLogin_idx`(`empresaId`, `githubLogin`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `FavoritoPasta` ADD CONSTRAINT `FavoritoPasta_empresaId_githubLogin_fkey` FOREIGN KEY (`empresaId`, `githubLogin`) REFERENCES `Favorito`(`empresaId`, `githubLogin`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FavoritoPasta` ADD CONSTRAINT `FavoritoPasta_pastaId_fkey` FOREIGN KEY (`pastaId`) REFERENCES `Pasta`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FavoritoPasta` ADD CONSTRAINT `FavoritoPasta_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `FavoritoPasta` ADD CONSTRAINT `FavoritoPasta_remocaoId_fkey` FOREIGN KEY (`remocaoId`) REFERENCES `RemocaoFavorito`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RemocaoFavorito` ADD CONSTRAINT `RemocaoFavorito_empresaId_fkey` FOREIGN KEY (`empresaId`) REFERENCES `Empresa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RemocaoFavorito` ADD CONSTRAINT `RemocaoFavorito_recrutadorId_fkey` FOREIGN KEY (`recrutadorId`) REFERENCES `Recrutador`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Copia a pasta única de cada favorito para a tabela nova. A coluna antiga Favorito.pastaId fica como estava.
INSERT INTO `FavoritoPasta` (`empresaId`, `githubLogin`, `pastaId`, `recrutadorId`, `criadoEm`)
SELECT `empresaId`, `githubLogin`, `pastaId`, `recrutadorId`, `criadoEm` FROM `Favorito` WHERE `pastaId` IS NOT NULL;

-- ===== 20261208120000_admin_assinatura =====
-- AlterTable
ALTER TABLE `Empresa` ADD COLUMN `adminEmail` VARCHAR(191) NULL,
    ADD COLUMN `adminSenhaHash` VARCHAR(191) NULL,
    ADD COLUMN `periodo` VARCHAR(191) NULL,
    ADD COLUMN `planoAte` DATETIME(3) NULL,
    ADD COLUMN `proximoPeriodo` VARCHAR(191) NULL,
    ADD COLUMN `proximoPlanoId` INTEGER NULL;

-- CreateTable
CREATE TABLE `Pagamento` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `empresaId` INTEGER NOT NULL,
    `plano` VARCHAR(191) NOT NULL,
    `periodo` VARCHAR(191) NOT NULL,
    `valorCentavos` INTEGER NOT NULL,
    `metodo` VARCHAR(191) NOT NULL,
    `detalhe` VARCHAR(191) NULL,
    `renovacao` BOOLEAN NOT NULL DEFAULT false,
    `criadoEm` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Pagamento_empresaId_criadoEm_idx`(`empresaId`, `criadoEm`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `Empresa_adminEmail_key` ON `Empresa`(`adminEmail`);

-- AddForeignKey
ALTER TABLE `Empresa` ADD CONSTRAINT `Empresa_proximoPlanoId_fkey` FOREIGN KEY (`proximoPlanoId`) REFERENCES `Plano`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Pagamento` ADD CONSTRAINT `Pagamento_empresaId_fkey` FOREIGN KEY (`empresaId`) REFERENCES `Empresa`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;


-- Os três planos com os limites de src/lib/planos.ts (antes só o Gratuito existia no banco).
INSERT INTO `Plano` (`nome`, `limiteBuscasMes`, `limiteFavoritos`, `limiteRecrutadores`, `limiteComparar`) VALUES
  ('Gratuito', 20, 10, 2, 2),
  ('Profissional', 200, 100, 10, 4),
  ('Empresarial', -1, -1, -1, 6)
ON DUPLICATE KEY UPDATE `limiteBuscasMes` = VALUES(`limiteBuscasMes`), `limiteFavoritos` = VALUES(`limiteFavoritos`),
  `limiteRecrutadores` = VALUES(`limiteRecrutadores`), `limiteComparar` = VALUES(`limiteComparar`);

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
INSERT INTO `_prisma_migrations` VALUES ('02be1b6e-0838-4bf8-9472-e23c1d31cdb6','642aceb576907c9a20d3e5e4237cd271ca1d15e92e9d1dc52e3f1893b2115e4d','2026-12-02 00:23:11.476','20261202002256_foto_avisos_contato_alterado',NULL,NULL,'2026-12-02 00:23:10.837',1),('5bb5ae5f-af38-4b60-adcd-ac8b5bb218cf','8e5eabc30d54e20d1f37701baf515b0f9977b1db6b971fde35a57b28030e18cf','2026-11-02 23:47:35.458','20261102234734_init',NULL,NULL,'2026-11-02 23:47:34.712',1),('7b15ce5d-56cb-4563-adfa-4024d4141577','56493432b97a404367dedfaf6b72eb90e6893740937a97a122064b9957b241da','2026-11-03 00:16:14.432','20261103000000_busca_chave',NULL,NULL,'2026-11-03 00:16:14.335',1),('a3ae2053-6835-4d56-ae45-4ff50293868f','7be531e2e6731a5b6769b2ef55291efe18199dd7ec72e6862060982e0669be92','2026-11-14 23:06:59.446','20261114230659_pastas',NULL,NULL,'2026-11-14 23:06:59.297',1),('ac8e1f4d-fdfa-4d51-87ea-bd5f03dad1b0','7cb17a07bbfae38ee14dda06bdaeeb3dbf6a6845b8827d34e47fb807cce42029','2026-11-15 01:48:43.265','20261115014841_funcoes_empresariais',NULL,NULL,'2026-11-15 01:48:41.847',1),('aef5349d-ab79-4a5e-9dc3-b70620da8efd','f8400a2fa07cbf01672b09bb337f2b7d236f15601ab7ada09322df52bc084f3f','2026-11-15 01:54:06.819','20261115015406_comparacao_logins',NULL,NULL,'2026-11-15 01:54:06.705',1),('b2ea5a80-747e-4cfb-9ce5-146fa186ba5f','b71658cbc84ce93a563aef2b666e68e687d03d5c0b07166a504a076bcd81e990','2026-11-03 12:34:19.914','20261103120000_recrutadores',NULL,NULL,'2026-11-03 12:34:19.679',1),('d49d7436-69f5-4f4f-922f-fd07001b1543','43b735d91e4a9aef0d1c9caf19f78ed4dc57623c59f0f0ff32baf2d5a954160f','2026-12-01 21:52:30.634','20261201215219_portfolios_contatos_atributos',NULL,NULL,'2026-12-01 21:52:29.522',1);
INSERT INTO `_prisma_migrations` VALUES ('dc054dca-05d8-442d-bbbc-e66963e51480','29ed0300ce0be6124ba958c65084887477ea7465815feb94732d48a2423de7fc','2026-12-03 17:34:08.669','20261203173335_favorito_varias_pastas',NULL,NULL,'2026-12-03 17:34:08.214',1);
INSERT INTO `_prisma_migrations` VALUES ('2808897f-8411-4aab-9933-ea4354b14b5a','cff0070d31146a7d8452cbe0d97bf7d067e5951451069ecb5c2413798bcfe9c4','2026-12-08 12:00:01.000','20261208120000_admin_assinatura',NULL,NULL,'2026-12-08 12:00:00.000',1);
