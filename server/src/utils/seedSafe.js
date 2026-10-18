/**
 * Non-destructive seeder: inserts the sample services and barbers ONLY into
 * collections that are currently empty. It never deletes anything and never
 * touches users (use `npm run seed` for the full destructive reset).
 */
const dotenv = require('dotenv');
const path = require('path');
dotenv.config({ path: path.join(__dirname, '../../.env') });

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Service = require('../models/Service');
const Barber = require('../models/Barber');
const { servicesData, barbersData } = require('./seedData');

const run = async () => {
  try {
    await connectDB();

    if ((await Service.countDocuments()) === 0) {
      const created = await Service.insertMany(servicesData);
      console.log(`✅ ${created.length} servicios insertados`);
    } else {
      console.log('⏭️  Servicios: la colección ya tiene datos, no se modifica');
    }

    if ((await Barber.countDocuments()) === 0) {
      const services = await Service.find().sort({ createdAt: 1 });
      const barbers = barbersData.map((barber, index) => ({
        ...barber,
        specialties: services.slice(index * 2, (index + 1) * 2).map((s) => s._id),
      }));
      const created = await Barber.insertMany(barbers);
      console.log(`✅ ${created.length} barberos insertados`);
    } else {
      console.log('⏭️  Barberos: la colección ya tiene datos, no se modifica');
    }

    await mongoose.disconnect();
  } catch (err) {
    console.error('❌ Error en el seeder seguro:', err.message);
    process.exitCode = 1;
    await mongoose.disconnect().catch(() => {});
  }
};

run();
