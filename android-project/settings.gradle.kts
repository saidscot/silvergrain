pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "SilvergrainStudio"
include(":app")
include(":core")
include(":camera")
include(":editor")
include(":filters")
include(":effects")
include(":presets")
include(":gallery")
include(":export")
include(":image-processing")
