export const manuales = [
  {
    id: "instalacion-tia-portal-v13",
    title: "Manual de Instalación de TIA Portal V13",
    subtitle: "Guía paso a paso para la configuración, actualización y activación del sistema",
    category: "Automatización Industrial",
    badge: "Siemens SIMATIC",
    version: "V13 SP1 / Updates",
    date: "25 de octubre de 2026",
    estimatedTime: "50 min",
    difficulty: "Intermedio",
    author: "Luis Angel Tapia Ramirez",
    image: "/manuales/tia-portal-v13.jpg",
    pdfUrl: "/manuales/Manual TIA portal.pdf",
    pdfFilename: "Manual_Instalacion_TIA_Portal_V13_Niklan.pdf",
    pdfSize: "2.0 MB",
    desc: "Guía técnica paso a paso para la extracción de archivos, instalación de STEP 7 Basic (Disco 1), S7-PLCSIM (Disco 2), Updates (Disco 3) y activación con Simatic EKB.",
    summary: "Manual completo desarrollado para la configuración e instalación de Totally Integrated Automation Portal (TIA Portal V13). Incluye la resolución de problemas frecuentes como la advertencia de reinicio persistente (PendingFileRenameOperations), rutas con espacios en Automation License Manager y activación de licencias de desarrollo.",
    tags: ["Siemens", "TIA Portal V13", "STEP 7", "PLCSIM", "WinCC", "ALM", "Simatic EKB"],
    
    // Capturas de pantalla previas de la carpeta Img-Tia
    previewImages: [
      {
        url: "/manuales/Img-Tia/img1-archivos a descargar.png",
        title: "Archivos requeridos organizados",
        caption: "Extracción y verificación de archivos comprimidos, imágenes ISO de STEP 7, PLCSIM y herramientas auxiliares."
      },
      {
        url: "/manuales/Img-Tia/img step7 disc1 ejecucion de instalador.png",
        title: "Montaje e instalador Disco 1",
        caption: "Exploración de la unidad virtual montada y ejecución de Start.exe con permisos de administrador."
      },
      {
        url: "/manuales/Img-Tia/img2 problema al ejecutar.png",
        title: "Solución de reinicio pendiente (Regedit)",
        caption: "Diálogo de error 'Restart required' y proceso de eliminación de PendingFileRenameOperations en el registro."
      }
    ],

    requirements: {
      os: "Windows 10 PRO / Windows 10 IOT Enterprise (64-bit)",
      ram: "8 GB a 16 GB de memoria RAM",
      storage: "70 GB a 100 GB de espacio libre en unidad C: (SSD recomendado)",
      cpu: "Intel Core i5 a 3.3 GHz o procesador equivalente"
    },

    prerequisites: [
      "Privilegios elevados de administrador en el sistema operativo.",
      "Espacio libre suficiente en disco duro (mínimo 70-100 GB en C:).",
      "Desactivar temporalmente antivirus / Windows Defender durante la activación de llaves.",
      "Herramienta para montaje de archivos ISO (integrada en Windows 10/11)."
    ],

    downloads: [
      {
        name: "Manual Oficial en PDF (Guía Completa)",
        size: "2.0 MB",
        type: "Documento PDF",
        url: "/manuales/Manual TIA portal.pdf",
        isMainManual: true
      },
      {
        name: "Siemens Automation License Manager V6.2 SP4",
        size: "~306 MB",
        type: "Instalador ejecutable",
        url: "#"
      },
      {
        name: "Herramienta Simatic EKB Install",
        size: "~9 MB",
        type: "Utilidad de activación",
        url: "#"
      },
      {
        name: "Imagen de disco S7-PLCSIM Disco 2",
        size: "~1.2 GB",
        type: "Imagen ISO",
        url: "#"
      }
    ],

    // Fases completas extraídas del manual oficial
    steps: [
      {
        phase: "Fase 1",
        number: 1,
        title: "Descarga y descompresión de archivos",
        description: "Descomprimir las carpetas descargadas (formato TIAPortalV13_ITESS-....zip) y comprobar que se encuentren los instaladores de Siemens ALM V6.2 SP4, Simatic_EKB y las imágenes de disco ISO (Step7_disco1.iso, PLCSIM_disco2.iso y Updates_disco3.iso).",
        tips: "Asegúrate de que las extensiones de las imágenes sean exactamente .iso para que Windows pueda montarlas directamente."
      },
      {
        phase: "Fase 2",
        number: 2,
        title: "Montado e instalación de STEP 7 Basic (Disco 1)",
        description: "Montar Step7_disco1.iso haciendo doble clic, ejecutar Start.exe como administrador y seleccionar Español como idioma del asistente. Seleccionar la opción de instalación 'Típica' para incluir paquetes básicos.",
        tips: "Si surge error con controladores de red (como siem_isotrans o s7pndiscoverydriver), pulsa en Aceptar para continuar."
      },
      {
        phase: "Fase 2 (Solución)",
        number: 3,
        title: "Solución al aviso de reinicio ('Restart required')",
        description: "Si el instalador indica que debes reiniciar el equipo, presiona Windows + R, escribe regedit y accede a HKEY_LOCAL_MACHINE\\SYSTEM\\CurrentControlSet\\Control\\Session Manager. Localiza el valor PendingFileRenameOperations, elimínalo y vuelve a ejecutar el instalador sin reiniciar.",
        tips: "Al finalizar la instalación de STEP 7, selecciona 'Omitir transferencia de licencias' y reinicia el equipo."
      },
      {
        phase: "Fase 2",
        number: 4,
        title: "Instalación de S7-PLCSIM (Disco 2)",
        description: "Expulsar el Disco 1, montar PLCSIM_disco2.iso e iniciar Start.exe como administrador. Si vuelve a solicitar reinicio previo, repetir el borrado de PendingFileRenameOperations en el registro. Finalizar la instalación y reiniciar.",
        tips: "PLCSIM te permitirá simular programas de autómatas S7-1200 sin necesidad de conectar un PLC físico."
      },
      {
        phase: "Fase 3",
        number: 5,
        title: "Instalación de Actualizaciones (Disco 3)",
        description: "Montar Updates_disco3.iso e instalar: 1) Update 4 de TIA Portal (carpeta 01_TIA_Portal_V13.0_SP1_Update_4) y 2) Update 1 de PLCSIM (carpeta 06_S7-PLCSIM_V13.0_SP1_Update_1). Cerrar ventanas de error de conexión en TIA Updater.",
        tips: "Una vez finalizadas ambas actualizaciones, reiniciar el equipo y expulsar la unidad virtual."
      },
      {
        phase: "Fase 4",
        number: 6,
        title: "Actualizar Siemens ALM V6.2 SP4 y activar licencias",
        description: "Ejecutar Siemens_Automation_License_Manager_V6.2_SP4.exe. Si aparece error por espacios en la ruta ('path without space character'), cambiar la carpeta de extracción a la raíz como C:\\ALM. Luego ejecutar Simatic_EKB como administrador, seleccionar TIA Portal v13, marcar 'Select>' y presionar 'Establecer Largos' (llave dorada).",
        tips: "Desactiva temporalmente la protección en tiempo real de Windows Defender antes de descomprimir y ejecutar Simatic EKB."
      },
      {
        phase: "Fase 5",
        number: 7,
        title: "Verificación y apertura de proyecto en TIA Portal V13",
        description: "Abrir Automation License Manager y confirmar en la unidad C: que las licencias de STEP 7, WinCC y PLCSIM tengan validez ilimitada ('Unlimited'). Iniciar TIA Portal V13, pulsar 'Create new project' y verificar que el software abra sin mensajes de licencia.",
        tips: "Reactiva la protección en tiempo real de Windows Defender al terminar la validación."
      }
    ]
  }
];
