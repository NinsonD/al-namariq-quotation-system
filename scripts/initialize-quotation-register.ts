import { importExistingQuotations } from '../src/lib/quotation/register';
import prisma from '../src/lib/db';

try { process.loadEnvFile('.env'); } catch { /* Deployment supplies environment values. */ }
importExistingQuotations().then(async () => {
  console.log(`Quotation register initialized: ${await prisma.quotationRegister.count()} existing records tracked.`);
}).catch(() => {
  console.error('Quotation register initialization failed. Existing references were not changed.');
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
