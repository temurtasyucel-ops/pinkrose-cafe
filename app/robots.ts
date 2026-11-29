import type {MetadataRoute} from 'next';
export default function robots():MetadataRoute.Robots{return {rules:{userAgent:'*',allow:'/',disallow:['/panel','/api/','/siparis/','/kampanya/']},sitemap:'https://www.pinkrosecafe.com.tr/sitemap.xml'};}
