require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Import models
const Admin = require('./models/Admin');
const Client = require('./models/Client');
const Case = require('./models/Case');
const Document = require('./models/Document');
const License = require('./models/License');

async function seedDatabase() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.DB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data (optional - comment out if you want to preserve data)
    // await Admin.deleteMany({});
    // await Client.deleteMany({});
    // await Case.deleteMany({});
    // await Document.deleteMany({});
    // await License.deleteMany({});

    // Seed Admin
    const existingAdmin = await Admin.findOne({ username: 'admin' });
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash('Admin@Hydrogem2024', 12);
      const admin = await Admin.create({
        username: 'admin',
        passwordHash: passwordHash,
        isActive: true,
        lastLogin: new Date()
      });
      console.log('Admin account created: username=admin, password=Admin@Hydrogem2024');
    } else {
      console.log('Admin account already exists');
    }

    // Seed sample clients
    const clients = await Client.create([
      {
        name: 'John Doe',
        email: 'john.doe@example.com',
        phone: '+1 234 567 8900',
        address: {
          street: '123 Main St',
          city: 'New York',
          state: 'NY',
          country: 'USA',
          postalCode: '10001'
        },
        status: 'active',
        notes: 'VIP client - priority handling'
      },
      {
        name: 'Jane Smith',
        email: 'jane.smith@example.com',
        phone: '+1 234 567 8901',
        address: {
          street: '456 Oak Ave',
          city: 'Los Angeles',
          state: 'CA',
          country: 'USA',
          postalCode: '90001'
        },
        status: 'active',
        notes: 'New client - onboarding in progress'
      },
      {
        name: 'Robert Johnson',
        email: 'robert.j@example.com',
        phone: '+1 234 567 8902',
        address: {
          street: '789 Pine Rd',
          city: 'Chicago',
          state: 'IL',
          country: 'USA',
          postalCode: '60601'
        },
        status: 'pending',
        notes: 'Awaiting documentation'
      }
    ]);
    console.log(`${clients.length} sample clients created`);

    // Seed sample cases
    const cases = await Case.create([
      {
        caseNumber: 'CASE-2024-001',
        client: clients[0]._id,
        title: 'Business License Application',
        description: 'Client needs business license for new venture in New York',
        type: 'license',
        status: 'in_progress',
        priority: 'high',
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        notes: [{
          content: 'Initial consultation completed',
          author: existingAdmin ? existingAdmin._id : null,
          createdAt: new Date()
        }]
      },
      {
        caseNumber: 'CASE-2024-002',
        client: clients[1]._id,
        title: 'Tax Filing Q4 2024',
        description: 'Quarterly tax filing for client business',
        type: 'tax',
        status: 'open',
        priority: 'medium',
        dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000)
      },
      {
        caseNumber: 'CASE-2024-003',
        client: clients[2]._id,
        title: 'Legal Consultation',
        description: 'General legal consultation for contract review',
        type: 'legal',
        status: 'pending_review',
        priority: 'low'
      }
    ]);
    console.log(`${cases.length} sample cases created`);

    // Seed sample documents
    const documents = await Document.create([
      {
        documentNumber: 'DOC-2024-001',
        client: clients[0]._id,
        case: cases[0]._id,
        title: 'Business Registration Certificate',
        description: 'Original business registration document',
        type: 'license',
        status: 'approved',
        fileName: 'business_registration.pdf',
        fileSize: 1024000,
        mimeType: 'application/pdf',
        tags: ['registration', 'business', 'license']
      },
      {
        documentNumber: 'DOC-2024-002',
        client: clients[1]._id,
        case: cases[1]._id,
        title: 'Tax Return Q3 2024',
        description: 'Quarterly tax return document',
        type: 'tax_return',
        status: 'under_review',
        fileName: 'tax_return_q3_2024.pdf',
        fileSize: 512000,
        mimeType: 'application/pdf',
        tags: ['tax', 'quarterly', '2024']
      }
    ]);
    console.log(`${documents.length} sample documents created`);

    // Seed sample licenses
    const licenses = await License.create([
      {
        licenseNumber: 'LIC-2024-001',
        client: clients[0]._id,
        type: 'business',
        category: 'General Business License',
        jurisdiction: {
          country: 'USA',
          state: 'NY',
          city: 'New York'
        },
        status: 'active',
        applicationDate: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
        issueDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        expiryDate: new Date(Date.now() + 335 * 24 * 60 * 60 * 1000),
        fees: {
          application: 100,
          issuance: 500,
          renewal: 300,
          currency: 'USD'
        },
        documents: [documents[0]._id],
        requirements: [
          { description: 'Business registration', completed: true, completedAt: new Date() },
          { description: 'Tax clearance', completed: true, completedAt: new Date() },
          { description: 'Background check', completed: false }
        ]
      }
    ]);
    console.log(`${licenses.length} sample licenses created`);

    console.log('Database seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
}

seedDatabase();
