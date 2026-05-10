#include <QApplication>
#include <QWebEngineView>
#include <QProcess>
#include <QTimer>
#include <QDir>
#include <QDebug>
#include <QMessageBox>

int main(int argc, char *argv[]) {
    QApplication app(argc, argv);
    
    QDir projectDir = QDir::current();
    if(projectDir.dirName() == "build") projectDir.cdUp();
    if(projectDir.dirName() == "native_launcher") projectDir.cdUp();

    qDebug() << "Project directory detected as:" << projectDir.absolutePath();

    QProcess npmInstallProcess;
    npmInstallProcess.setWorkingDirectory(projectDir.absolutePath());
    qDebug() << "Running 'npm install' in the background...";
    
#ifdef Q_OS_WIN
    npmInstallProcess.start("cmd.exe", QStringList() << "/c" << "npm" << "install");
#else
    npmInstallProcess.start("npm", QStringList() << "install");
#endif
    
    npmInstallProcess.waitForFinished(-1);

    QProcess* backendProcess = new QProcess(&app);
    backendProcess->setWorkingDirectory(projectDir.absolutePath());
    qDebug() << "Starting server with 'npm run dev'...";

#ifdef Q_OS_WIN
    backendProcess->start("cmd.exe", QStringList() << "/c" << "npm" << "run" << "dev");
#else
    backendProcess->start("npm", QStringList() << "run" << "dev");
#endif
    
    if(!backendProcess->waitForStarted()) {
        QMessageBox::critical(nullptr, "Startup Error", "Failed to start local backend server. Make sure you have Node and npm installed.");
        return 1;
    }

    QWebEngineView view;
    view.setWindowTitle("OS-Studio Desktop");
    view.resize(1280, 800);

    QTimer::singleShot(3500, [&view](){
        view.load(QUrl("http://localhost:3000"));
        view.show();
    });

    int exitCode = app.exec();
    
    backendProcess->terminate();
    backendProcess->waitForFinished(2000);
    if(backendProcess->state() != QProcess::NotRunning) {
        backendProcess->kill();
    }
    
    return exitCode;
}
