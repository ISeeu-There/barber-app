pipeline {
    agent any

    tools {
        nodejs 'NodeJS-20'
        jdk 'JDK-17'
    }

    environment {
        // Adjust these paths if your Jenkins agent uses custom SDK locations
        ANDROID_HOME = "${env.ANDROID_HOME ?: '/opt/android-sdk'}"
        PATH = "${env.ANDROID_HOME}/cmdline-tools/latest/bin:${env.ANDROID_HOME}/platform-tools:${env.PATH}"
    }

    options {
        timeout(time: 30, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '10', artifactNumToKeepStr: '5'))
        timestamps()
        ansiColor('xterm')
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Install pnpm & Dependencies') {
            steps {
                sh '''
                    echo "--- Installing pnpm ---"
                    npm install -g pnpm@9
                    pnpm --version

                    echo "--- Installing project dependencies ---"
                    pnpm install --no-frozen-lockfile
                '''
            }
        }

        stage('Lint & Typecheck') {
            steps {
                sh '''
                    echo "--- Running TypeScript check ---"
                    pnpm run lint
                '''
            }
        }

        stage('Build Web Assets') {
            steps {
                sh '''
                    echo "--- Building production web assets with Vite ---"
                    pnpm run build
                '''
            }
        }

        stage('Sync Native Android') {
            steps {
                sh '''
                    echo "--- Syncing Capacitor Android project ---"
                    npx cap sync android
                '''
            }
        }

        stage('Build Android APK') {
            steps {
                sh '''
                    echo "--- Building Android Debug APK ---"
                    cd android
                    chmod +x gradlew
                    ./gradlew assembleDebug --stacktrace
                '''
            }
        }
    }

    post {
        success {
            echo "Build & APK compilation successful!"
            archiveArtifacts artifacts: 'android/app/build/outputs/apk/debug/*.apk', 
                             fingerprint: true, 
                             allowEmptyArchive: false
        }
        failure {
            echo "CI/CD Pipeline failed! Check the console output above."
        }
        always {
            cleanWs deleteDirs: true, notFailBuild: true, patterns: [[pattern: 'node_modules', type: 'EXCLUDE']]
        }
    }
}

