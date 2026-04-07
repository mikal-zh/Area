import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config'
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  const config = new DocumentBuilder()
    .setTitle('AREA Server API')
    .setDescription('The AREA Server API description')
    .setVersion('1.0')
    .addTag('area-server')
    .build();

  app.use(cookieParser());

  app.enableCors({
    origin: [
      `${configService.get('VITE_FRONTEND_URL')}`,
      "http://localhost:8081"
    ],
    methods: 'GET,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'ngrok-skip-browser-warning', 'Access-Control-Allow-Origin'],
    optionsSuccessStatus: 200
  });

  app.useGlobalPipes(new ValidationPipe());
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  const port = configService.get<number>('PORT') || 8080;
  await app.listen(port, '0.0.0.0');

  console.log(`🚀 Server running on http://localhost:${port} 🚀`);
  console.log(`📚 API Documentation available at http://localhost:${port}/api 📚`);
}

bootstrap();
