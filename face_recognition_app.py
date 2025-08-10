import tkinter as tk
from tkinter import ttk, messagebox
import cv2
import os
import shutil
import numpy as np
from datetime import datetime
import csv
from PIL import Image, ImageTk

class FaceRecognitionApp:
    def __init__(self, root):
        self.root = root
        self.root.title("OpenCV Face Recognition Demo")
        self.root.geometry("500x400")
        self.root.configure(bg="#2c3e50")
        self.save_dir = 'registered_faces'
        self.metadata_file = 'registered_faces/metadata.txt'
        self.attendance_file = 'attendance.csv'
        self.face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
        self.recognizer = None

        self.style = ttk.Style()
        self.style.theme_use('clam')
        self.style.configure('TLabel', background="#2c3e50", foreground="white", font=("Segoe UI", 14))
        self.style.configure('TButton', font=("Segoe UI", 12), padding=10)
        self.style.map('TButton',
                       foreground=[('pressed', 'white'), ('active', '#2980b9')],
                       background=[('pressed', '#2980b9'), ('active', '#3498db')])

        self.create_homepage()

    def create_homepage(self):
        for widget in self.root.winfo_children():
            widget.destroy()

        ttk.Label(self.root, text="OpenCV Face Recognition Demo", font=("Segoe UI", 20, "bold")).pack(pady=30)

        ttk.Button(self.root, text="Register Face", command=self.open_registration_page).pack(pady=15, ipadx=10, ipady=5)
        ttk.Button(self.root, text="Face Recognition", command=self.open_recognition_page).pack(pady=15, ipadx=10, ipady=5)
        ttk.Button(self.root, text="View Registered Faces", command=self.open_view_faces_page).pack(pady=15, ipadx=10, ipady=5)
        ttk.Button(self.root, text="View Attendance", command=self.open_attendance_page).pack(pady=15, ipadx=10, ipady=5)
        ttk.Button(self.root, text="Exit", command=self.root.quit).pack(pady=15, ipadx=10, ipady=5)

    def open_registration_page(self):
        for widget in self.root.winfo_children():
            widget.destroy()

        ttk.Label(self.root, text="Register Face", font=("Helvetica", 14)).pack(pady=10)

        ttk.Label(self.root, text="Name:").pack()
        self.name_entry = ttk.Entry(self.root)
        self.name_entry.pack()

        ttk.Label(self.root, text="ID:").pack()
        self.id_entry = ttk.Entry(self.root)
        self.id_entry.pack()

        ttk.Button(self.root, text="Start Registration", command=self.start_registration).pack(pady=10)
        ttk.Button(self.root, text="Back", command=self.create_homepage).pack(pady=10)

    def start_registration(self):
        name = self.name_entry.get().strip()
        id_ = self.id_entry.get().strip()
        if not name or not id_:
            messagebox.showerror("Error", "Please enter both name and ID.")
            return

        person_dir = os.path.join(self.save_dir, f"{id_}_{name}")
        if os.path.exists(person_dir):
            shutil.rmtree(person_dir)
        os.makedirs(person_dir, exist_ok=True)

        cap = cv2.VideoCapture(0)
        if not cap.isOpened():
            messagebox.showerror("Error", "Camera not available or permission denied.")
            return

        count = 0
        max_samples = 20
        messagebox.showinfo("Info", "Starting face registration. Press 'q' to quit early.")

        while count < max_samples:
            ret, frame = cap.read()
            if not ret:
                break
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            faces = self.face_cascade.detectMultiScale(gray, 1.3, 5)
            for (x, y, w, h) in faces:
                count += 1
                face_img = gray[y:y+h, x:x+w]
                face_img = cv2.resize(face_img, (200, 200))
                cv2.imwrite(os.path.join(person_dir, f'face_{count}.jpg'), face_img)
                cv2.rectangle(frame, (x, y), (x+w, y+h), (0, 255, 0), 2)
                cv2.putText(frame, f'Samples: {count}/{max_samples}', (10, 30),
                            cv2.FONT_HERSHEY_SIMPLEX, 1, (0, 255, 0), 2)
            cv2.imshow('Register Faces', frame)
            if cv2.waitKey(1) & 0xFF == ord('q'):
                break

        cap.release()
        cv2.destroyAllWindows()

        # Save metadata
        with open(self.metadata_file, 'a') as f:
            f.write(f"{id_},{name}\n")

        messagebox.showinfo("Info", f"Face registration completed for {name} ({id_}).")
        self.create_homepage()

    def open_recognition_page(self):
        for widget in self.root.winfo_children():
            widget.destroy()

        ttk.Label(self.root, text="Face Recognition", font=("Helvetica", 14)).pack(pady=10)
        ttk.Button(self.root, text="Start Recognition", command=self.start_recognition).pack(pady=10)
        ttk.Button(self.root, text="Back", command=self.create_homepage).pack(pady=10)

    def mark_attendance(self, person_id, name):
        """Mark attendance for a recognized person"""
        timestamp = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        date = datetime.now().strftime('%Y-%m-%d')
        
        if os.path.exists(self.attendance_file):
            with open(self.attendance_file, 'r', newline='') as f:
                reader = csv.reader(f)
                for row in reader:
                    if len(row) >= 3 and row[0] == person_id and row[2] == date:
                        return
        
        with open(self.attendance_file, 'a', newline='') as f:
            writer = csv.writer(f)
            writer.writerow([person_id, name, date, timestamp])

    def start_recognition(self):
        try:
            if not os.path.exists(self.save_dir):
                messagebox.showerror("Error", "No registered faces found. Please register faces first.")
                return

            # Load metadata
            id_name_map = {}
            if os.path.exists(self.metadata_file):
                with open(self.metadata_file, 'r') as f:
                    for line in f:
                        id_, name = line.strip().split(',', 1)
                        id_name_map[id_] = name

            # Prepare training data
            faces = []
            labels = []
            label_map = {}
            current_label = 0

            for folder in os.listdir(self.save_dir):
                folder_path = os.path.join(self.save_dir, folder)
                if os.path.isdir(folder_path):
                    current_label += 1
                    label_map[current_label] = folder
                    for img_name in os.listdir(folder_path):
                        if img_name.endswith('.jpg'):
                            img_path = os.path.join(folder_path, img_name)
                            img = cv2.imread(img_path, cv2.IMREAD_GRAYSCALE)
                            if img is not None:
                                faces.append(img)
                                labels.append(current_label)

            if not faces:
                messagebox.showerror("Error", "No face images found for training.")
                return

            recognizer = cv2.face.LBPHFaceRecognizer_create()
            recognizer.train(faces, np.array(labels))

            cap = cv2.VideoCapture(0)
            if not cap.isOpened():
                messagebox.showerror("Error", "Camera not available or permission denied.")
                return

            messagebox.showinfo("Info", "Starting real-time face recognition. Press 'q' to quit.")

            while True:
                ret, frame = cap.read()
                if not ret:
                    break

                gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
                faces_detected = self.face_cascade.detectMultiScale(gray, 1.3, 5)
                
                for (x, y, w, h) in faces_detected:
                    face_img = gray[y:y+h, x:x+w]
                    face_img = cv2.resize(face_img, (200, 200))
                    label, confidence = recognizer.predict(face_img)

                    if confidence < 100:
                        folder_name = label_map.get(label, "Unknown")
                        try:
                            id_, name = folder_name.split('_', 1)
                            text = f"{name} ({id_})"
                            color = (0, 255, 0)
                            self.mark_attendance(id_, name)
                        except:
                            text = "Unknown"
                            color = (0, 0, 255)
                    else:
                        text = "Unknown"
                        color = (0, 0, 255)

                    cv2.rectangle(frame, (x, y), (x+w, y+h), color, 2)
                    cv2.putText(frame, text, (x, y-10),
                                cv2.FONT_HERSHEY_SIMPLEX, 0.8, color, 2)

                cv2.imshow('Real-Time Face Recognition', frame)
                if cv2.waitKey(1) & 0xFF == ord('q'):
                    break

            cap.release()
            cv2.destroyAllWindows()
        except Exception as e:
            messagebox.showerror("Error", f"An error occurred during recognition: {e}")

    def open_view_faces_page(self):
        for widget in self.root.winfo_children():
            widget.destroy()

        ttk.Label(self.root, text="Registered Faces", font=("Helvetica", 14)).pack(pady=10)

        if not os.path.exists(self.save_dir):
            ttk.Label(self.root, text="No registered faces found.").pack(pady=10)
            ttk.Button(self.root, text="Back", command=self.create_homepage).pack(pady=10)
            return

        canvas = tk.Canvas(self.root)
        scrollbar = ttk.Scrollbar(self.root, orient="vertical", command=canvas.yview)
        scrollable_frame = ttk.Frame(canvas)

        scrollable_frame.bind(
            "<Configure>",
            lambda e: canvas.configure(
                scrollregion=canvas.bbox("all")
            )
        )

        canvas.create_window((0, 0), window=scrollable_frame, anchor="nw")
        canvas.configure(yscrollcommand=scrollbar.set)

        def delete_face_folder(folder_name):
            confirm = messagebox.askyesno("Confirm Delete", f"Are you sure you want to delete {folder_name}?")
            if confirm:
                folder_path = os.path.join(self.save_dir, folder_name)
                if os.path.exists(folder_path):
                    shutil.rmtree(folder_path)
                self.open_view_faces_page()

        for folder in os.listdir(self.save_dir):
            folder_path = os.path.join(self.save_dir, folder)
            if os.path.isdir(folder_path):
                frame = ttk.Frame(scrollable_frame)
                frame.pack(pady=5, fill="x")

                label = ttk.Label(frame, text=folder)
                label.pack(side="left", padx=5)

                del_button = ttk.Button(frame, text="Delete", width=8, command=lambda f=folder: delete_face_folder(f))
                del_button.pack(side="right", padx=5)

        canvas.pack(side="left", fill="both", expand=True)
        scrollbar.pack(side="right", fill="y")

        ttk.Button(self.root, text="Back", command=self.create_homepage).pack(pady=10)

    def open_attendance_page(self):
        for widget in self.root.winfo_children():
            widget.destroy()

        ttk.Label(self.root, text="Attendance Records", font=("Helvetica", 14)).pack(pady=10)

        if not os.path.exists(self.attendance_file):
            ttk.Label(self.root, text="No attendance records found.").pack(pady=10)
            ttk.Button(self.root, text="Back", command=self.create_homepage).pack(pady=10)
            return

        frame = ttk.Frame(self.root)
        frame.pack(pady=10, padx=10, fill="both", expand=True)

        tree = ttk.Treeview(frame, columns=('ID', 'Name', 'Date', 'Time'), show='headings')
        tree.heading('ID', text='ID')
        tree.heading('Name', text='Name')
        tree.heading('Date', text='Date')
        tree.heading('Time', text='Time')

        with open(self.attendance_file, 'r', newline='') as f:
            reader = csv.reader(f)
            for row in reader:
                if len(row) >= 4:
                    tree.insert('', 'end', values=row)

        tree.pack(side="left", fill="both", expand=True)

        scrollbar = ttk.Scrollbar(frame, orient="vertical", command=tree.yview)
        scrollbar.pack(side="right", fill="y")
        tree.configure(yscrollcommand=scrollbar.set)

        button_frame = ttk.Frame(self.root)
        button_frame.pack(pady=10)

        ttk.Button(button_frame, text="Refresh", command=self.open_attendance_page).pack(side="left", padx=5)
        ttk.Button(button_frame, text="Back", command=self.create_homepage).pack(side="left", padx=5)

if __name__ == "__main__":
    root = tk.Tk()
    app = FaceRecognitionApp(root)
    root.mainloop()
