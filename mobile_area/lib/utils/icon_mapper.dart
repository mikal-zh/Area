
import 'package:flutter/material.dart';

class ServiceIconMapper {
  static IconData getIconForService(String serviceName) {
    final name = serviceName.toLowerCase().trim();

    switch (name) {
      case 'discord':
        return Icons.chat_bubble_outline;
      case 'slack':
        return Icons.tag;
      case 'telegram':
        return Icons.send;
      case 'whatsapp':
        return Icons.phone;

      case 'github':
        return Icons.code;
      case 'gitlab':
        return Icons.source;
      case 'bitbucket':
        return Icons.build;

      case 'google':
      case 'google drive':
      case 'gdrive':
        return Icons.cloud;
      case 'gmail':
        return Icons.email;
      case 'google calendar':
      case 'calendar':
        return Icons.calendar_today;
      case 'google sheets':
      case 'sheets':
        return Icons.table_chart;
      case 'google docs':
      case 'docs':
        return Icons.description;

      case 'twitch':
        return Icons.live_tv;
      case 'youtube':
        return Icons.play_circle_outline;
      case 'spotify':
        return Icons.music_note;
      case 'soundcloud':
        return Icons.audiotrack;

      case 'figma':
        return Icons.design_services;
      case 'canva':
        return Icons.palette;

      case 'notion':
        return Icons.note;
      case 'trello':
        return Icons.view_kanban;
      case 'asana':
        return Icons.assignment;
      case 'todoist':
        return Icons.check_box;

      case 'dropbox':
        return Icons.folder;
      case 'onedrive':
        return Icons.cloud_upload;

      case 'twitter':
      case 'x':
        return Icons.alternate_email;
      case 'facebook':
        return Icons.thumb_up;
      case 'instagram':
        return Icons.camera_alt;
      case 'linkedin':
        return Icons.business;
      case 'reddit':
        return Icons.forum;

      case 'strava':
        return Icons.directions_run;
      case 'fitbit':
        return Icons.favorite;

      case 'weather':
      case 'météo':
      case 'openweathermap':
        return Icons.wb_sunny;

      case 'unsplash':
        return Icons.photo_library;
      case 'imgur':
        return Icons.image;

      case 'calendly':
        return Icons.event;

      case 'notifications':
      case 'notification':
        return Icons.notifications_active;

      case 'email':
      case 'mail':
        return Icons.mail_outline;

      case 'webhook':
      case 'webhooks':
        return Icons.webhook;

      case 'rss':
        return Icons.rss_feed;

      case 'timer':
      case 'time':
        return Icons.timer;

      default:
        return Icons.settings;
    }
  }

  static Color getColorForService(String serviceName) {
    final name = serviceName.toLowerCase().trim();

    switch (name) {
      case 'discord':
        return const Color(0xFF5865F2);
      case 'github':
        return const Color(0xFF24292E);
      case 'google':
        return const Color(0xFFDB4437);
      case 'spotify':
        return const Color(0xFF1DB954);
      case 'twitch':
        return const Color(0xFF9146FF);
      case 'reddit':
        return const Color(0xFFFF4500);
      case 'facebook':
        return const Color(0xFF1877F2);
      case 'twitter':
      case 'x':
        return const Color(0xFF1DA1F2);
      case 'linkedin':
        return const Color(0xFF0077B5);
      case 'instagram':
        return const Color(0xFFE4405F);
      case 'youtube':
        return const Color(0xFFFF0000);
      case 'slack':
        return const Color(0xFF4A154B);
      case 'figma':
        return const Color(0xFFF24E1E);
      case 'notion':
        return const Color(0xFF000000);
      case 'trello':
        return const Color(0xFF0052CC);
      case 'dropbox':
        return const Color(0xFF0061FF);
      case 'strava':
        return const Color(0xFFFC4C02);
      case 'unsplash':
        return const Color(0xFF000000);
      case 'calendly':
        return const Color(0xFF006BFF);
      default:
        return Colors.grey;
    }
  }
}
