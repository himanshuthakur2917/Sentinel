"use client";
import { getPasswordStrength } from "@/lib/utils/passwordStrength";
import {
    validateEmail,
    validatePassword,
} from "@/lib/validators/auth.validator";
import { LogInFormData } from "@/interfaces/auth.interface";
import "@/styles/auth.style.css";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SignInPage } from "@/components/Auth/login-form";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

const LogInPage = () => {
    const router = useRouter();
    const supabase = createClient();

    const [formData, setFormData] = useState({
        email: "",
        password: "",
    });


    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState<{ [key: string]: boolean }>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState(false);

    const handleBlur = (field: string) => {
        setTouched({ ...touched, [field]: true });
        if (field === "email" || field === "password") {
            validateField(field, formData[field]);
        }
    };

    const validateField = (field: string, value: string) => {
        let error = "";
        switch (field) {
            case "email":
                error = validateEmail(value);
                break;
            case "password":
                error = validatePassword(value);
                break;
            default:
                break;
        }
        setErrors({ ...errors, [field]: error });
        return error;
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name , value } = e.target;
        setFormData({ ...formData, [name]: value });
        if (touched[name]) {
            validateField(name, value);
        }
    };

    const passwordStrength = getPasswordStrength(formData.password);

    const handleSignIn = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const formData = new FormData(event.currentTarget);
        const formEntries = Object.fromEntries(formData.entries());
        const inputData: LogInFormData = {
            email: formEntries.email as string,
            password: formEntries.password as string,
        };
        setFormData(inputData);

        const emailError = validateEmail(inputData.email);
        const passwordError = validatePassword(inputData.password);

        const newErrors = {
            email: emailError,
            password: passwordError,
        };

        setErrors(newErrors);
        setTouched({ email: true, password: true });

        if (!emailError && !passwordError) {
            try {
                setIsSubmitting(true);
                const {error} =await supabase.auth.signInWithPassword({
                    email: inputData.email,
                    password: inputData.password,
                });

                if (error) {
                    console.log(error.message);
                }
                
                toast.success("Login Successful!", {
                    description: `Welcome back! Redirecting to dashboard...`,
                    duration: 3000,
                });

                setTimeout(() => {
                    router.push("/dashboard");
                }, 1000);
                
            } catch (error) {
                console.error("Login error:", error);
                const errorMessage = (error as { message?: string })?.message || "Login failed. Please try again.";
                toast.error("Login Failed", {
                    description: errorMessage,
                    duration: 4000,
                });
                setSubmitSuccess(false);
            } finally {
                setIsSubmitting(false);
            }
        }
    };    const handleGoogleSignIn = () => {
        console.log("Continue with Google clicked");
        alert("Continue with Google clicked");
    };

    const handleResetPassword = () => {
        alert("Reset Password clicked");
    };

    const handleCreateAccount = () => {
        router.push("/sign-up");
    };

    return (
        <div className=" text-foreground">
            <SignInPage
                heroImageSrc="https://images.unsplash.com/photo-1642615835477-d303d7dc9ee9?w=2160&q=80"
                onSignIn={handleSignIn}
                onGoogleSignIn={handleGoogleSignIn}
                onResetPassword={handleResetPassword}
                onCreateAccount={handleCreateAccount}
                onBlur={handleBlur}
                onChange={handleChange}
                passwordStrength={passwordStrength}
                errors={errors}
                touched={touched}
            />
        </div>
    );
};

export default LogInPage;