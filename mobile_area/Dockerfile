FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive
ENV JAVA_VERSION=17
ENV ANDROID_SDK_ROOT=/android-sdk
ENV ANDROID_TOOLS_URL="https://dl.google.com/android/repository/commandlinetools-linux-9477386_latest.zip"
ENV ANDROID_VERSION=33
ENV ANDROID_BUILD_TOOLS_VERSION=33.0.2
ENV FLUTTER_CHANNEL=stable
ENV FLUTTER_VERSION=3.24.3
ENV FLUTTER_ROOT="/flutter"

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    git \
    unzip \
    xz-utils \
    zip \
    libglu1-mesa \
    openjdk-${JAVA_VERSION}-jdk \
    wget \
    && rm -rf /var/lib/apt/lists/*

ENV JAVA_HOME=/usr/lib/jvm/java-${JAVA_VERSION}-openjdk-amd64

ENV PATH="${JAVA_HOME}/bin:${ANDROID_SDK_ROOT}/cmdline-tools/latest/bin:${ANDROID_SDK_ROOT}/platform-tools:${PATH}"

RUN mkdir -p .android ${ANDROID_SDK_ROOT} && \
    touch .android/repositories.cfg && \
    wget -q -O android_tools.zip ${ANDROID_TOOLS_URL} && \
    unzip -q android_tools.zip -d ${ANDROID_SDK_ROOT} && \
    rm android_tools.zip && \
    mv ${ANDROID_SDK_ROOT}/cmdline-tools ${ANDROID_SDK_ROOT}/latest && \
    mkdir -p ${ANDROID_SDK_ROOT}/cmdline-tools && \
    mv ${ANDROID_SDK_ROOT}/latest ${ANDROID_SDK_ROOT}/cmdline-tools/latest

RUN yes "y" | sdkmanager --licenses > /dev/null 2>&1 && \
    sdkmanager "build-tools;${ANDROID_BUILD_TOOLS_VERSION}" && \
    sdkmanager "platforms;android-${ANDROID_VERSION}" && \
    sdkmanager "platform-tools"

RUN git clone https://github.com/flutter/flutter.git ${FLUTTER_ROOT} && \
    cd ${FLUTTER_ROOT} && \
    git checkout stable

ENV PATH="${FLUTTER_ROOT}/bin:${PATH}"

RUN flutter doctor --android-licenses && \
    flutter config --no-analytics

WORKDIR /app

COPY pubspec.yaml pubspec.lock ./

RUN flutter pub get

COPY . .

# add --release for production build and maybe --split-per-abi for smaller apks per cpus architectures
RUN flutter build apk

RUN mkdir -p /web/public/apk && cp build/app/outputs/flutter-apk/app-release.apk /web/public/apk/Area.apk

CMD ["tail", "-f", "/dev/null"]