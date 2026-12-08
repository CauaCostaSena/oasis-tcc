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
