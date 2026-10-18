const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../../.env') });

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');

// Models
const Service = require('../models/Service');
const Barber = require('../models/Barber');
const User = require('../models/User');

const { servicesData, barbersData } = require('./seedData');

const seedDB = async () => {
  try {
    await connectDB();
    
    // Clear existing data
    await Service.deleteMany();
    await Barber.deleteMany();
    await User.deleteMany();
    
    console.log('🗑️ Datos antiguos eliminados');

    // Insert Services
    const createdServices = await Service.insertMany(servicesData);
    console.log(`✅ ${createdServices.length} Servicios insertados`);

    // Insert Barbers (and link to services)
    const barbersWithServices = barbersData.map((barber, index) => ({
      ...barber,
      specialties: createdServices.slice(index * 2, (index + 1) * 2).map(s => s._id)
    }));
    await Barber.insertMany(barbersWithServices);
    console.log(`✅ ${barbersWithServices.length} Barberos insertados`);

    // Insert Admin User (hash password before storing)
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('password123', salt);
    await User.create({
      name: 'Admin',
      email: 'admin@barber.com',
      password: hashedPassword,
      role: 'admin'
    });
    console.log('✅ Usuario Admin creado (admin@barber.com / password123)');

    console.log('🚀 Base de datos lista!');
    process.exit();
  } catch (err) {
    console.error('❌ Error en el seeder:', err);
    process.exit(1);
  }
};

seedDB();
