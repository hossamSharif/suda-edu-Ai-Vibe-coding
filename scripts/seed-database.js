#!/usr/bin/env node

/**
 * Database Seeder
 * This script populates the database with realistic Arabic/English sample data
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

// Sample data in Arabic and English
const SAMPLE_DATA = {
  organizations: [
    {
      name: 'جامعة الملك سعود',
      name_translations: {
        ar: 'جامعة الملك سعود',
        en: 'King Saud University',
        es: 'Universidad Rey Saud',
        fr: 'Université Roi Saoud'
      },
      description: 'إحدى أعرق الجامعات السعودية المتخصصة في التعليم العالي والبحث العلمي',
      description_translations: {
        ar: 'إحدى أعرق الجامعات السعودية المتخصصة في التعليم العالي والبحث العلمي',
        en: 'One of the most prestigious Saudi universities specializing in higher education and scientific research',
        es: 'Una de las universidades saudíes más prestigiosas especializada en educación superior e investigación científica',
        fr: 'L\'une des universités saoudiennes les plus prestigieuses spécialisée dans l\'enseignement supérieur et la recherche scientifique'
      },
      contact_email: 'info@ksu.edu.sa',
      website: 'https://ksu.edu.sa',
      is_active: true
    },
    {
      name: 'معهد الإدارة العامة',
      name_translations: {
        ar: 'معهد الإدارة العامة',
        en: 'Institute of Public Administration',
        es: 'Instituto de Administración Pública',
        fr: 'Institut d\'Administration Publique'
      },
      description: 'معهد متخصص في تطوير الكوادر الإدارية والحكومية',
      description_translations: {
        ar: 'معهد متخصص في تطوير الكوادر الإدارية والحكومية',
        en: 'Specialized institute for developing administrative and governmental personnel',
        es: 'Instituto especializado en el desarrollo de personal administrativo y gubernamental',
        fr: 'Institut spécialisé dans le développement du personnel administratif et gouvernemental'
      },
      contact_email: 'info@ipa.edu.sa',
      website: 'https://ipa.edu.sa',
      is_active: true
    },
    {
      name: 'أكاديمية التعلم الرقمي',
      name_translations: {
        ar: 'أكاديمية التعلم الرقمي',
        en: 'Digital Learning Academy',
        es: 'Academia de Aprendizaje Digital',
        fr: 'Académie d\'Apprentissage Numérique'
      },
      description: 'منصة تعليمية متخصصة في التعليم الإلكتروني والتقنيات الحديثة',
      description_translations: {
        ar: 'منصة تعليمية متخصصة في التعليم الإلكتروني والتقنيات الحديثة',
        en: 'Educational platform specialized in e-learning and modern technologies',
        es: 'Plataforma educativa especializada en e-learning y tecnologías modernas',
        fr: 'Plateforme éducative spécialisée dans l\'e-learning et les technologies modernes'
      },
      contact_email: 'contact@dla.edu',
      website: 'https://dla.edu',
      is_active: true
    }
  ],

  categories: [
    {
      name: 'تقنية المعلومات',
      name_translations: {
        ar: 'تقنية المعلومات',
        en: 'Information Technology',
        es: 'Tecnología de la Información',
        fr: 'Technologie de l\'Information'
      },
      description: 'دورات في البرمجة وتطوير الأنظمة وإدارة قواعد البيانات',
      description_translations: {
        ar: 'دورات في البرمجة وتطوير الأنظمة وإدارة قواعد البيانات',
        en: 'Courses in programming, systems development, and database management',
        es: 'Cursos de programación, desarrollo de sistemas y gestión de bases de datos',
        fr: 'Cours de programmation, développement de systèmes et gestion de bases de données'
      },
      icon: 'monitor',
      color: '#3b82f6',
      display_order: 1,
      is_visible: true
    },
    {
      name: 'إدارة الأعمال',
      name_translations: {
        ar: 'إدارة الأعمال',
        en: 'Business Administration',
        es: 'Administración de Empresas', 
        fr: 'Administration des Affaires'
      },
      description: 'مهارات القيادة والإدارة وريادة الأعمال',
      description_translations: {
        ar: 'مهارات القيادة والإدارة وريادة الأعمال',
        en: 'Leadership, management, and entrepreneurship skills',
        es: 'Habilidades de liderazgo, gestión y emprendimiento',
        fr: 'Compétences en leadership, gestion et entrepreneuriat'
      },
      icon: 'briefcase',
      color: '#10b981',
      display_order: 2,
      is_visible: true
    },
    {
      name: 'اللغات',
      name_translations: {
        ar: 'اللغات',
        en: 'Languages',
        es: 'Idiomas',
        fr: 'Langues'
      },
      description: 'تعلم اللغات العربية والإنجليزية والأجنبية',
      description_translations: {
        ar: 'تعلم اللغات العربية والإنجليزية والأجنبية',
        en: 'Learn Arabic, English, and foreign languages',
        es: 'Aprende árabe, inglés e idiomas extranjeros',
        fr: 'Apprendre l\'arabe, l\'anglais et les langues étrangères'
      },
      icon: 'globe',
      color: '#f59e0b',
      display_order: 3,
      is_visible: true
    }
  ]
};

async function seedDatabase() {
  console.log('🌱 Seeding Database with Sample Data...');
  console.log('=' .repeat(50));

  let totalSuccess = 0;
  let totalErrors = 0;

  try {
    // 1. Seed Organizations
    console.log('\n📊 Seeding Organizations...');
    for (const org of SAMPLE_DATA.organizations) {
      try {
        const { data, error } = await supabase
          .from('organizations')
          .insert(org)
          .select()
          .single();

        if (error) {
          if (error.code === '23505') { // Unique constraint violation
            console.log(`⚠️  Organization ${org.name} already exists`);
          } else {
            console.log(`❌ Failed to create ${org.name}: ${error.message}`);
            totalErrors++;
          }
        } else {
          console.log(`✅ Created organization: ${data.name}`);
          totalSuccess++;
        }
      } catch (error) {
        console.log(`❌ Error creating organization ${org.name}: ${error.message}`);
        totalErrors++;
      }
    }

    // 2. Seed Categories
    console.log('\n📂 Seeding Categories...');
    for (const category of SAMPLE_DATA.categories) {
      try {
        const { data, error } = await supabase
          .from('categories')
          .insert(category)
          .select()
          .single();

        if (error) {
          if (error.code === '23505') {
            console.log(`⚠️  Category ${category.name} already exists`);
          } else {
            console.log(`❌ Failed to create ${category.name}: ${error.message}`);
            totalErrors++;
          }
        } else {
          console.log(`✅ Created category: ${data.name}`);
          totalSuccess++;
        }
      } catch (error) {
        console.log(`❌ Error creating category ${category.name}: ${error.message}`);
        totalErrors++;
      }
    }

    // 3. Create Sample Courses (need organization and category IDs)
    console.log('\n📚 Creating Sample Courses...');
    
    // Get organization and category IDs
    const { data: orgs } = await supabase.from('organizations').select('id, name');
    const { data: categories } = await supabase.from('categories').select('id, name');

    if (orgs && orgs.length > 0 && categories && categories.length > 0) {
      const sampleCourses = [
        {
          title: 'أساسيات البرمجة بلغة JavaScript',
          title_translations: {
            ar: 'أساسيات البرمجة بلغة JavaScript',
            en: 'JavaScript Programming Fundamentals',
            es: 'Fundamentos de Programación JavaScript',
            fr: 'Fondamentaux de la Programmation JavaScript'
          },
          description: 'تعلم أساسيات البرمجة بلغة JavaScript من الصفر حتى الاحتراف',
          description_translations: {
            ar: 'تعلم أساسيات البرمجة بلغة JavaScript من الصفر حتى الاحتراف',
            en: 'Learn JavaScript programming fundamentals from scratch to proficiency',
            es: 'Aprende los fundamentos de la programación JavaScript desde cero hasta la competencia',
            fr: 'Apprenez les fondamentaux de la programmation JavaScript de zéro à la maîtrise'
          },
          organization_id: orgs[0].id,
          category_id: categories.find(c => c.name.includes('تقنية'))?.id,
          subscription_type: 'FREE',
          level: 'BEGINNER',
          estimated_duration: 40,
          instructor_name: 'د. محمد العلي',
          is_public: true,
          is_featured: true,
          is_approved: true
        },
        {
          title: 'إدارة المشاريع الحديثة',
          title_translations: {
            ar: 'إدارة المشاريع الحديثة',
            en: 'Modern Project Management',
            es: 'Gestión Moderna de Proyectos',
            fr: 'Gestion de Projet Moderne'
          },
          description: 'دورة شاملة في إدارة المشاريع باستخدام الأساليب الحديثة',
          description_translations: {
            ar: 'دورة شاملة في إدارة المشاريع باستخدام الأساليب الحديثة',
            en: 'Comprehensive course in project management using modern methodologies',
            es: 'Curso completo de gestión de proyectos utilizando metodologías modernas',
            fr: 'Cours complet de gestion de projet utilisant des méthodologies modernes'
          },
          organization_id: orgs[1].id,
          category_id: categories.find(c => c.name.includes('إدارة'))?.id,
          subscription_type: 'PAID',
          price: 299.00,
          currency: 'SAR',
          level: 'INTERMEDIATE',
          estimated_duration: 60,
          instructor_name: 'أ. فاطمة الزهراني',
          is_public: true,
          is_featured: false,
          is_approved: true
        },
        {
          title: 'اللغة الإنجليزية للأعمال',
          title_translations: {
            ar: 'اللغة الإنجليزية للأعمال',
            en: 'Business English',
            es: 'Inglés de Negocios',
            fr: 'Anglais des Affaires'
          },
          description: 'تطوير مهارات اللغة الإنجليزية في بيئة العمل والأعمال',
          description_translations: {
            ar: 'تطوير مهارات اللغة الإنجليزية في بيئة العمل والأعمال',
            en: 'Develop English language skills in work and business environments',
            es: 'Desarrollar habilidades en inglés en entornos de trabajo y negocios',
            fr: 'Développer les compétences en anglais dans les environnements de travail et d\'affaires'
          },
          organization_id: orgs[2].id,
          category_id: categories.find(c => c.name.includes('اللغات'))?.id,
          subscription_type: 'PAID',
          price: 199.00,
          currency: 'SAR',
          level: 'INTERMEDIATE',
          estimated_duration: 30,
          instructor_name: 'Prof. Sarah Johnson',
          is_public: true,
          is_featured: true,
          is_approved: true
        }
      ];

      for (const course of sampleCourses) {
        try {
          const { data, error } = await supabase
            .from('courses')
            .insert(course)
            .select()
            .single();

          if (error) {
            console.log(`❌ Failed to create course ${course.title}: ${error.message}`);
            totalErrors++;
          } else {
            console.log(`✅ Created course: ${data.title}`);
            totalSuccess++;

            // Create a sample module for this course
            const moduleData = {
              course_id: data.id,
              title: 'المقدمة والأساسيات',
              title_translations: {
                ar: 'المقدمة والأساسيات',
                en: 'Introduction and Basics',
                es: 'Introducción y Conceptos Básicos',
                fr: 'Introduction et Bases'
              },
              description: 'الوحدة الأولى - مقدمة عامة وأساسيات المادة',
              description_translations: {
                ar: 'الوحدة الأولى - مقدمة عامة وأساسيات المادة',
                en: 'First module - General introduction and subject basics',
                es: 'Primer módulo - Introducción general y conceptos básicos',
                fr: 'Premier module - Introduction générale et bases du sujet'
              },
              display_order: 1,
              is_published: true
            };

            const { data: moduleResult, error: moduleError } = await supabase
              .from('modules')
              .insert(moduleData)
              .select()
              .single();

            if (moduleError) {
              console.log(`❌ Failed to create module: ${moduleError.message}`);
              totalErrors++;
            } else {
              console.log(`   ✅ Created module: ${moduleResult.title}`);
              totalSuccess++;

              // Create a sample lesson for this module
              const lessonData = {
                module_id: moduleResult.id,
                title: 'الدرس الأول',
                title_translations: {
                  ar: 'الدرس الأول',
                  en: 'First Lesson',
                  es: 'Primera Lección',
                  fr: 'Première Leçon'
                },
                content: 'مرحباً بكم في هذا الدرس التعليمي. سنتعلم اليوم...',
                content_translations: {
                  ar: 'مرحباً بكم في هذا الدرس التعليمي. سنتعلم اليوم...',
                  en: 'Welcome to this educational lesson. Today we will learn...',
                  es: 'Bienvenidos a esta lección educativa. Hoy aprenderemos...',
                  fr: 'Bienvenue à cette leçon éducative. Aujourd\'hui nous apprendrons...'
                },
                display_order: 1,
                is_preview: true,
                estimated_duration: 15,
                is_published: true
              };

              const { data: lessonResult, error: lessonError } = await supabase
                .from('lessons')
                .insert(lessonData)
                .select()
                .single();

              if (lessonError) {
                console.log(`❌ Failed to create lesson: ${lessonError.message}`);
                totalErrors++;
              } else {
                console.log(`     ✅ Created lesson: ${lessonResult.title}`);
                totalSuccess++;
              }
            }
          }
        } catch (error) {
          console.log(`❌ Error creating course ${course.title}: ${error.message}`);
          totalErrors++;
        }
      }
    }

    // Summary
    console.log('\n' + '='.repeat(50));
    console.log('📋 DATABASE SEEDING SUMMARY');
    console.log('='.repeat(50));
    console.log(`✅ Successfully created: ${totalSuccess} records`);
    console.log(`❌ Failed to create: ${totalErrors} records`);

    if (totalSuccess > 0) {
      console.log('\n🎉 Database seeded successfully!');
      console.log('📊 Your database now contains:');
      console.log('   • Organizations with multilingual names');
      console.log('   • Course categories with descriptions');
      console.log('   • Sample courses with proper relationships');
      console.log('   • Course modules and lessons');
      console.log('\n🔗 You can now test the platform with real data');
    }

    return totalSuccess > 0;

  } catch (error) {
    console.error('❌ Fatal error seeding database:', error.message);
    return false;
  }
}

// Run the script
if (require.main === module) {
  seedDatabase()
    .then((success) => {
      process.exit(success ? 0 : 1);
    })
    .catch((error) => {
      console.error('❌ Fatal error:', error);
      process.exit(1);
    });
}

module.exports = { seedDatabase };