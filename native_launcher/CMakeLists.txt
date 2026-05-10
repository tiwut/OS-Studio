cmake_minimum_required(VERSION 3.10)
project(OS_Studio_Launcher)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Find Qt5 or Qt6
find_package(QT NAMES Qt6 Qt5 REQUIRED COMPONENTS Core Widgets WebEngineWidgets)
find_package(Qt${QT_VERSION_MAJOR} REQUIRED COMPONENTS Core Widgets WebEngineWidgets)

set(PROJECT_SOURCES main.cpp)

add_executable(OS_Studio_Launcher ${PROJECT_SOURCES})
target_link_libraries(OS_Studio_Launcher PRIVATE 
    Qt${QT_VERSION_MAJOR}::Core 
    Qt${QT_VERSION_MAJOR}::Widgets 
    Qt${QT_VERSION_MAJOR}::WebEngineWidgets
)
