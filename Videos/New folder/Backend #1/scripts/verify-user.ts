import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function verifyUser() {
  try {
    const phone = '0532231535';
    const password = 'yardenadmin';

    console.log('🔍 Looking for user with phone:', phone);
    
    const user = await prisma.user.findFirst({
      where: { phone },
    });

    if (!user) {
      console.log('❌ User not found!');
      return;
    }

    console.log('✅ User found!');
    console.log('ID:', user.id);
    console.log('Name:', user.firstName, user.lastName);
    console.log('Phone:', user.phone);
    console.log('Email:', user.email || 'N/A');
    console.log('Role:', user.role);
    console.log('Active:', user.isActive);
    console.log('Created:', user.createdAt);

    // Verify password
    const passwordMatch = await bcrypt.compare(password, user.password);
    console.log('\n🔐 Password verification:', passwordMatch ? '✅ CORRECT' : '❌ INCORRECT');

    if (passwordMatch && user.isActive) {
      console.log('\n✅✅✅ USER IS READY TO LOGIN! ✅✅✅');
      console.log('\n📝 Login Credentials:');
      console.log('   Phone:', phone);
      console.log('   Password:', password);
      console.log('\n🌐 Login URL: http://localhost:3000/login');
    } else {
      console.log('\n⚠️ User exists but cannot login');
      if (!passwordMatch) console.log('   - Password mismatch');
      if (!user.isActive) console.log('   - Account is inactive');
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

verifyUser();

