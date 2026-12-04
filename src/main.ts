import { createApp } from 'vue';
import '@1337exp/taoui/styles.css';
import '@/assets/font/roboto.css';
import '@/styles/app.css';
import App from './App.vue';
import { registerAppIcons } from './icons';

registerAppIcons();

createApp(App).mount('#app');
