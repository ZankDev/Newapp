import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function createUser() {
  try {
    const firstName = 'Jordan';
    const lastName = 'passo';
    const phone = '0532231535';
    const password = 'yardenadmin';

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { phone },
        ],
      },
    });

    if (existingUser) {
      console.log('❌ User with this phone already exists!');
      console.log('Updating existing user...');
      
      const updated = await prisma.user.update({
        where: { id: existingUser.id },
        data: {
          firstName,
          lastName,
          password: hashedPassword,
          role: 'ADMIN',
          isActive: true,
        },
      });
      
      console.log('✅ User updated successfully!');
      console.log('User ID:', updated.id);
      console.log('Name:', updated.firstName, updated.lastName);
      console.log('Phone:', updated.phone);
      console.log('Role:', updated.role);
      return;
    }

    // Create new user
    const user = await prisma.user.create({
      data: {
        firstName,
        lastName,
        phone,
        password: hashedPassword,
        role: 'ADMIN',
        isActive: true,
      },
    });

    console.log('✅ User created successfully!');
    console.log('User ID:', user.id);
    console.log('Name:', user.firstName, user.lastName);
    console.log('Phone:', user.phone);
    console.log('Role:', user.role);
    console.log('\n📝 Login credentials:');
    console.log('Phone:', phone);
    console.log('Password:', password);
    console.log('\n🌐 You can now login at: http://localhost:3000/login');
    
  } catch (error) {
    console.error('❌ Error creating user:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

createUser();

