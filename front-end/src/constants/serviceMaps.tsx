import {
    SiGoogle,
    SiDiscord,
    SiGithub,
    SiSpotify,
    SiX,
    SiReddit,
    SiSlack,
    SiUnsplash,
    SiStrava,
    SiDropbox,
    SiFigma,
    SiCalendly,
} from "react-icons/si";

import { IoIosMail, IoMdTime } from "react-icons/io";

import { FaCloudMoonRain, FaLinkedin } from "react-icons/fa";

import { MdSms } from "react-icons/md";

export const iconMap: Record<string, React.ElementType> = {
    Google: SiGoogle,
    'Google Drive': SiGoogle,
    'Google Calendar': SiGoogle,
    Discord: SiDiscord,
    Github: SiGithub,
    Spotify: SiSpotify,
    Mailer: IoIosMail,
    X: SiX,
    Reddit: SiReddit,
    Timer: IoMdTime,
    Slack: SiSlack,
    Unsplash: SiUnsplash,
    Strava: SiStrava,
    Dropbox: SiDropbox,
    Linkedin: FaLinkedin,
    Figma: SiFigma,
    Calendly: SiCalendly,
    Weather: FaCloudMoonRain,
    Sms: MdSms,
};

export const colorMap: Record<string, string> = {
    Google: "#2d75f1",
    'Google Drive': "#2d75f1",
    'Google Calendar': "#2d75f1",
    Discord: "#7289da",
    Timer: "#4b8c72ff",
    Github: "#000000",
    Spotify: "#00da4c",
    Mailer: "#d41313ff",
    X: "#000000",
    Reddit: "#FF4500",
    Slack: "#4a154b",
    Unsplash: "#000000",
    Strava: "#fb4e05",
    Dropbox: "#0061fe",
    Linkedin: "#007bb5",
    Figma: "#3b3e51",
    Calendly: "#0870ff",
    Weather: "#1f2144ff",
    Sms: "#edd142ff",
};

export const capitalize = (s: string) => {
    if (typeof s !== 'string') return s;
    if (s.toLowerCase() === 'x') return 'X';
    return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
};