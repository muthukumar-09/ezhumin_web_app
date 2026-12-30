/**
 * EZHUMIN TECHNOLOGIES — Structured Technology Domains Data Source
 * Consumed dynamically by js/domains.js on domains.html
 */

window.EZHUMIN_DOMAINS = [
    {
        slug: 'mechanical-design',
        num: '01',
        title: 'Mechanical Design',
        shortTitle: 'Mechanical Design',
        category: 'CAD & PRODUCT ENGINEERING',
        description:
            'High-precision 3D CAD modeling, SolidWorks mechanical assemblies, custom enclosures, and functional rapid prototypes engineered for real-world manufacturing.',
        overview:
            'Our Mechanical Design division transforms rough product concepts into production-ready engineering assemblies. From parametric CAD modeling and tolerance analysis to sheet-metal enclosures, robotic linkages, and drone airframes, every component is validated for strength, manufacturability, and assembly precision.',
        tags: ['3D CAD Modeling', 'SolidWorks', 'Mechanical Assemblies', 'Product Design', 'Prototyping'],
        technologies: [
            'SolidWorks 3D CAD & Assemblies',
            'Autodesk Fusion 360',
            'GD&T & Tolerance Stack-up Analysis',
            'Finite Element Analysis (FEA)',
            'Sheet Metal & Enclosure Design',
            'DFM / DFA Optimization'
        ],
        applications: [
            'Custom enclosures for industrial IoT and embedded controllers',
            'Lightweight quadcopter frames and UAV structural brackets',
            'Multi-axis robotic arm linkages and automated grippers',
            'EV powertrain mounts, brackets, and thermal housings',
            'Consumer hardware product prototyping and mechanical validation'
        ],
        capabilities: [
            { title: 'Concept to CAD', desc: 'Complete 3D parametric models built from sketches, dimensions, or reverse-engineered hardware.' },
            { title: 'Assembly Validation', desc: 'Interference checks, motion studies, and exploded manufacturing drawings (BOM & STEP/IGES).' },
            { title: 'Rapid Prototyping', desc: 'Fast fit-and-function physical validation integrated with our in-house 3D Printing workflow.' }
        ],
        image: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1200&q=85',
        galleryImage: 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=1200&q=80',
        icon: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`
    },
    {
        slug: 'embedded-systems',
        num: '02',
        title: 'Embedded Systems',
        shortTitle: 'Embedded Systems',
        category: 'HARDWARE & FIRMWARE',
        description:
            'End-to-end embedded hardware design, STM32/ESP32/Arduino microcontrollers, custom PCB layouts, and reliable real-time firmware development.',
        overview:
            'We architect rugged, power-efficient embedded systems engineered for continuous industrial, agricultural, and commercial operation. Our team handles everything from microcontroller selection and schematic capture to multi-layer PCB routing, bare-metal/RTOS firmware, and wireless telemetry integration.',
        tags: ['Microcontrollers', 'Arduino', 'ESP32', 'STM32', 'PCB Design', 'Firmware Development'],
        technologies: [
            'STM32, ESP32, AVR & ARM Cortex-M',
            'Arduino & PlatformIO Ecosystems',
            'Embedded C / C++ & FreeRTOS',
            'KiCad & Altium PCB Design',
            'SPI, I2C, UART, CAN & Modbus Protocols',
            'BLE, Wi-Fi, LoRa & GSM Telemetry'
        ],
        applications: [
            'Smart industrial monitoring and automated sensor nodes',
            'Wireless agricultural soil, moisture, and irrigation controllers',
            'Wearable biomedical telemetry and health-tracking devices',
            'Custom motor control and battery management firmware',
            'Final-year engineering prototypes and commercial MVP boards'
        ],
        capabilities: [
            { title: 'Schematic & PCB Layout', desc: 'Clean, EMC-conscious single and multi-layer PCBs delivered with Gerber and BOM packages.' },
            { title: 'Reliable Firmware', desc: 'Deterministic C/C++ firmware with watchdog safety, OTA updates, and low-power sleep tuning.' },
            { title: 'Hardware Bring-Up', desc: 'Oscilloscope debugging, sensor calibration, field stress testing, and documentation.' }
        ],
        image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=85',
        galleryImage: 'https://images.unsplash.com/photo-1555664424-778a1e5e1b48?auto=format&fit=crop&w=1200&q=80',
        icon: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="1" x2="9" y2="4"/><line x1="15" y1="1" x2="15" y2="4"/><line x1="9" y1="20" x2="9" y2="23"/><line x1="15" y1="20" x2="15" y2="23"/><line x1="20" y1="9" x2="23" y2="9"/><line x1="20" y1="14" x2="23" y2="14"/><line x1="1" y1="9" x2="4" y2="9"/><line x1="1" y1="14" x2="4" y2="14"/></svg>`
    },
    {
        slug: 'robotics',
        num: '03',
        title: 'Robotics',
        shortTitle: 'Robotics',
        category: 'AUTONOMOUS SYSTEMS',
        description:
            'Industrial robotic arms, autonomous mobile robots (AMRs), precision motion control, sensor fusion, and intelligent robotic automation systems.',
        overview:
            'Our Robotics division brings together mechanical kinematics, real-time motor control, embedded intelligence, and computer vision to build purposeful autonomous machines. We design systems ranging from educational robotic platforms to custom industrial pick-and-place automation cells.',
        tags: ['Industrial Robotics', 'Autonomous Robots', 'Robotic Automation', 'Robot Programming', 'Motion Control'],
        technologies: [
            'ROS / ROS2 Robot Software Stacks',
            'Servo, Stepper & BLDC Motion Control',
            'LiDAR, IMU & Ultrasonic Sensor Fusion',
            'PID & Closed-Loop Control Algorithms',
            'Python, C++ & Kinematics Simulation',
            'PLC & Industrial Automation Interfacing'
        ],
        applications: [
            'Autonomous line-following, SLAM mapping, and warehouse mobile robots',
            'Multi-DOF articulated robotic arms for pick-and-place tasks',
            'Automated material sorting and conveyor inspection cells',
            'Agricultural weeding, seeding, and monitoring field rovers',
            'Academic robotics labs and competition platforms'
        ],
        capabilities: [
            { title: 'Electromechanical Design', desc: 'Integrated chassis, actuator sizing, gear trains, and torque calculations.' },
            { title: 'Navigation & Autonomy', desc: 'Obstacle avoidance, waypoint following, and vision-guided targeting.' },
            { title: 'Control Firmware', desc: 'High-rate closed-loop PID motor drivers with safe emergency-stop logic.' }
        ],
        image: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1200&q=85',
        galleryImage: 'https://images.unsplash.com/photo-1561557944-6e7860d1a7eb?auto=format&fit=crop&w=1200&q=80',
        icon: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8" y2="16"/><line x1="16" y1="16" x2="16" y2="16"/></svg>`
    },
    {
        slug: '3d-printing',
        num: '04',
        title: '3D Printing',
        shortTitle: '3D Printing',
        category: 'ADDITIVE MANUFACTURING',
        description:
            'High-detail FDM and SLA 3D printing, CAD preparation, rapid prototyping, and low-volume custom engineering component manufacturing.',
        overview:
            'Accelerate product iteration with our precision additive manufacturing workflow. We convert digital CAD files into durable functional prototypes, enclosures, brackets, and showcase models using tuned FDM and high-resolution SLA printing processes across engineering-grade polymers.',
        tags: ['FDM Printing', 'SLA Printing', '3D Modeling', 'Rapid Prototyping', 'Product Manufacturing'],
        technologies: [
            'High-Precision FDM Printing (PLA, PETG, ABS, TPU)',
            'Resin SLA High-Detail Printing',
            'Slicing Optimization & Support Engineering',
            '3D Scanning & CAD Mesh Repair',
            'Post-Processing, Sanding & Finishing',
            'Small-Batch Functional Production'
        ],
        applications: [
            'Custom electronics enclosures with snap-fits and mounting bosses',
            'Drone chassis arms, camera gimbals, and sensor mounts',
            'Architectural, medical, and mechanical concept models',
            'Replacement industrial brackets, gears, and jigs/fixtures',
            'Rapid iteration testing before expensive injection tooling'
        ],
        capabilities: [
            { title: 'Print-Ready Optimization', desc: 'Wall thickness, infill density, and orientation tuned for maximum part strength.' },
            { title: 'Fast Turnaround', desc: 'Rapid prototype batches enabling quick real-world fit and stress checks.' },
            { title: 'Multi-Material Options', desc: 'Rigid, heat-resistant, flexible, and smooth resin finishes matched to your use case.' }
        ],
        image: 'assets/images/domains/3d_printing_hero.jpg?v=1',
        galleryImage: 'assets/images/domains/3d_printing_gallery.jpg?v=1',
        icon: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>`
    },
    {
        slug: 'drone-technology',
        num: '05',
        title: 'Drone Technology',
        shortTitle: 'Drone Technology',
        category: 'UAV & AERIAL SYSTEMS',
        description:
            'Custom UAV development, aerodynamic airframe design, flight controller calibration, autonomous GPS navigation, and aerial telemetry solutions.',
        overview:
            'We design, assemble, tune, and validate multirotor and specialized UAV platforms built for real field missions. Combining carbon-fiber structural design, Pixhawk/ArduPilot flight stacks, long-range telemetry, and payload integration, our drones deliver reliable autonomous flight performance.',
        tags: ['UAV Development', 'Drone Design', 'Flight Controllers', 'Autonomous Navigation', 'Aerial Technology'],
        technologies: [
            'Pixhawk, ArduPilot & PX4 Autopilot Stacks',
            'Custom Frame Design & Thrust Calculations',
            'ESC, BLDC & LiPo Power Integration',
            'GPS Waypoint & Autonomous Mission Planning',
            'FPV Video & Long-Range MAVLink Telemetry',
            'Agricultural Spraying & Sensor Payloads'
        ],
        applications: [
            'Precision agriculture crop monitoring and spraying drones',
            'Aerial mapping, surveying, and infrastructure inspection',
            'Autonomous delivery and payload drop prototypes',
            'Search-and-rescue thermal/vision UAV research platforms',
            'Student aeronautical & capstone flight systems'
        ],
        capabilities: [
            { title: 'Airframe Engineering', desc: 'Weight-optimized frame design, vibration isolation, and CG balancing.' },
            { title: 'Flight Tuning', desc: 'PID tuning, compass/IMU calibration, failsafe setup, and hover validation.' },
            { title: 'Mission Autonomy', desc: 'Ground control station integration with automated takeoff, waypoints, and RTL.' }
        ],
        image: 'https://images.unsplash.com/photo-1508614589041-895b88991e3e?auto=format&fit=crop&w=1200&q=85',
        galleryImage: 'https://images.unsplash.com/photo-1473968512647-3e447244af8f?auto=format&fit=crop&w=1200&q=80',
        icon: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 12m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0"/><path d="M4 6l5 4"/><path d="M20 6l-5 4"/><path d="M4 18l5-4"/><path d="M20 18l-5-4"/><circle cx="4" cy="6" r="2"/><circle cx="20" cy="6" r="2"/><circle cx="4" cy="18" r="2"/><circle cx="20" cy="18" r="2"/></svg>`
    },
    {
        slug: 'research-development',
        num: '06',
        title: 'Research & Development (R&D)',
        shortTitle: 'R&D',
        category: 'INNOVATION & VALIDATION',
        description:
            'Applied product research, experimental prototyping, cross-disciplinary engineering solutions, and rigorous hardware prototype testing.',
        overview:
            'Our R&D lab bridges academic curiosity and practical industrial execution. We partner with startups, colleges, and enterprises to investigate technical feasibility, build proof-of-concept systems, validate performance under real-world conditions, and document repeatable engineering outcomes.',
        tags: ['Product Research', 'Innovation', 'Experimental Development', 'Engineering Solutions', 'Prototype Testing'],
        technologies: [
            'Feasibility Studies & System Architecture',
            'Proof-of-Concept (PoC) Rapid Builds',
            'Hybrid Renewable Energy & Agro-Tech Labs',
            'Edge AI / TinyML Experimental Integration',
            'Bench Testing, Data Logging & Telemetry',
            'Technical Documentation & Validation Reports'
        ],
        applications: [
            'Novel hybrid solar-wind energy harvesting systems',
            'Smart city, environmental, and water-quality monitoring PoCs',
            'Custom biomedical sensor research prototypes',
            'Industrial process automation feasibility pilots',
            'Institution-funded innovation and patent-ready builds'
        ],
        capabilities: [
            { title: 'Structured Experimentation', desc: 'Hypothesis-driven component testing with measurable performance benchmarks.' },
            { title: 'Multidisciplinary Integration', desc: 'Seamless collaboration across mechanical, electrical, embedded, and software teams.' },
            { title: 'Field Validation', desc: 'Outdoor endurance testing, telemetry analysis, and iterative refinement cycles.' }
        ],
        image: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1200&q=85',
        galleryImage: 'https://images.unsplash.com/photo-1581093588401-fbb62a02f120?auto=format&fit=crop&w=1200&q=80',
        icon: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 9V3"/><path d="M14 9V3"/><path d="M10 9l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9"/></svg>`
    },
    {
        slug: 'electrical-engineering',
        num: '07',
        title: 'Electrical Engineering',
        shortTitle: 'Electrical Engineering',
        category: 'POWER & CIRCUIT SYSTEMS',
        description:
            'High-efficiency PCB circuit design, power electronics, inverter systems, BLDC motor controllers, and complete electrical system development.',
        overview:
            'Our Electrical Engineering team delivers dependable power and circuit architectures for modern machines, renewable systems, and industrial equipment. From DC-DC converters and battery management circuits to high-current motor drives and relay panels, safety and efficiency come first.',
        tags: ['PCB Circuit Design', 'Power Electronics', 'Motor Controllers', 'Electrical Systems', 'Circuit Development'],
        technologies: [
            'AC-DC / DC-DC Power Converter Design',
            'Inverter & Solar/Wind MPPT Controllers',
            'BLDC, Brushed & Induction Motor Drives',
            'Battery Management Systems (BMS)',
            'Circuit Simulation (LTspice / Proteus)',
            'Protection, Relay & Control Panel Wiring'
        ],
        applications: [
            'Solar-wind hybrid renewable energy charge & lighting units',
            'EV battery pack protection and motor drive controllers',
            'Industrial automation distribution and relay panels',
            'Precision lab power supplies and load testing rigs',
            'Custom sensor conditioning and isolation boards'
        ],
        capabilities: [
            { title: 'Power Circuit Design', desc: 'Thermal-aware component sizing, MOSFET/IGBT gate drivers, and surge protection.' },
            { title: 'Simulation & Verification', desc: 'Pre-build waveform modeling followed by real load and efficiency testing.' },
            { title: 'Safe Panel Integration', desc: 'Clean wiring harnesses, fusing, grounding, and clear electrical schematics.' }
        ],
        image: 'https://images.unsplash.com/photo-1517077304055-6e89abbf09b0?auto=format&fit=crop&w=1200&q=85',
        galleryImage: 'https://images.unsplash.com/photo-1563770660941-20978e870e26?auto=format&fit=crop&w=1200&q=80',
        icon: `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`
    }
];
