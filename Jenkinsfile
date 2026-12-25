pipeline {
  // Imagen con Node y Chromium; su versión debe coincidir con la de @playwright/test
  agent { docker { image 'mcr.microsoft.com/playwright:v1.65.2-noble'; args '--ipc=host' } }
  environment {
    CI = 'true'
    HOME = "${WORKSPACE}"
  }
  stages {
    stage('Instalar') { steps { sh 'npm ci' } }
    stage('Lint') { steps { sh 'npx ng lint' } }
    stage('Pruebas unitarias') {
      steps {
        sh '''
          export CHROME_BIN=$(node -e "console.log(require('@playwright/test').chromium.executablePath())")
          npm test -- --watch=false --browsers=ChromeHeadlessCI
        '''
      }
    }
    stage('Build') { steps { sh 'npm run build -- --configuration production' } }
    stage('E2E responsive') { steps { sh 'npm run test:responsive' } }
  }
}
