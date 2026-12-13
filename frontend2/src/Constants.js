// `npm run dev` reads VITE_API_URL from .env.development; production builds use the default.
export const baseURL = import.meta.env.VITE_API_URL ?? "https://muhammad-razi-ur-rehman-portfolio-backend.vercel.app";

export function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            // Does this cookie string begin with the name we want?
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}