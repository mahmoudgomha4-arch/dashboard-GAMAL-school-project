import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";

// تم وضع البيانات الحقيقية لمشروعك هنا
const firebaseConfig = {
    projectId: "dashboard-school-82294",
    databaseURL: "https://dashboard-school-82294-default-rtdb.firebaseio.com",
    authDomain: "dashboard-school-82294.firebaseapp.com",
    storageBucket: "dashboard-school-82294.appspot.com"
};

// تشغيل فايربيز وقاعدة البيانات
const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
export const studentsRef = ref(db, "students");