"use client";
import { OnBoardingNamePage, SignUpPage } from "@/components/Auth/signup-form";
import { NameFormData, RegisterFormData } from "@/interfaces/auth.interface";
import { createClient } from "@/lib/supabase/client";
import { getPasswordStrength } from "@/lib/utils/passwordStrength";
import {
  validateConfirmPassword,
  validateEmail,
  validateFirstName,
  validatePassword,
} from "@/lib/validators/auth.validator";
import "@/styles/auth.style.css";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const RegisterPage = () => {
  const router = useRouter();
  const supabaseClient = createClient();

  const [formData, setFormData] = useState<RegisterFormData>({
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [fullName, setFullName] = useState<NameFormData>({
    first: "",
    last: "",
  });

  const [user, setUser] = useState<{ [key: string]: string }>({});

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [touched, setTouched] = useState<{ [key: string]: boolean }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const [showSignUpPage, setShowSignUpPage] = useState(true);
  const [showOnBoardingNamePage, setShowOnBoardingNamePage] = useState(false);

  useEffect(() => {
    if (submitSuccess) {
      const timer1 = setTimeout(() => {
        setShowSignUpPage(false);
      }, 915);

      const timer2 = setTimeout(() => {
        setShowOnBoardingNamePage(true);
      }, 1000);

      return () => {
        clearTimeout(timer1);
        clearTimeout(timer2);
      };
    }
  }, [submitSuccess]);

  const handleBlur = (field: string) => {
    setTouched({ ...touched, [field]: true });
    console.log(
      validateField(field, formData[field] || fullName[field]),
      errors
    );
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
      case "confirmPassword":
        error = validateConfirmPassword(formData.password, value);
        break;
      case "first":
        error = validateFirstName(value);
        break;
      default:
        break;
    }
    setErrors({ ...errors, [field]: error });
    return error;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const field = e.target.name;

    if (field === "first" || field === "last") {
      setFullName({ ...fullName, [name]: value });
      console.log(fullName);
    } else {
      setFormData({ ...formData, [name]: value });
    }

    if (touched[name]) {
      console.log(validateField(name, value));
    }
  };

  useEffect(() => {
    if (touched["confirmPassword"] && formData.confirmPassword) {
      validateField("confirmPassword", formData.confirmPassword);
    }
  }, [formData.password]);

  const passwordStrength = getPasswordStrength(formData.password);

  const handleSignUp = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitSuccess(false);

    const form = new FormData(event.currentTarget);
    const formEntries = Object.fromEntries(form.entries());
    const inputData: RegisterFormData = {
      email: formEntries.email as string,
      password: formEntries.password as string,
      confirmPassword: formEntries.confirmPassword as string,
    };

    const emailError = validateEmail(inputData.email);
    const passwordError = validatePassword(inputData.password);
    const confirmPasswordError = validateConfirmPassword(
      inputData.password,
      inputData.confirmPassword
    );

    const newErrors = {
      email: emailError,
      password: passwordError,
      confirmPassword: confirmPasswordError,
    };

    setErrors(newErrors);
    setTouched({ email: true, password: true, confirmPassword: true });

    if (!emailError && !passwordError) {
      setSubmitSuccess(true);
      setFormData(inputData);
      setErrors({});
    }
  };

  async function checkUserExists(email: string) {
    const res = await fetch("/api/auth/user-exists", {
      method: "POST",
      body: JSON.stringify({ email }),
    });

    const { exists } = await res.json();
    return exists;
  }

  const registerUser = async () => {
    const { data, error } = await supabaseClient.auth.signUp({
      email: formData.email,
      password: formData.password,
      options: {
        data: {
          first_name: fullName.first.trim(),
          last_name: fullName.last.trim(),
        },
        emailRedirectTo: "http://localhost:3000/auth/callback",
      },
    });
    if (error) {
      console.error("Error during sign up:", error.message);
    } else {
      console.log("Sign up successful:", data);
      alert(
        "Sign up successful! Please check your email to verify your account."
      );
      router.push("/login");
    }
  };

  const handleNameInput = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const formEntries = Object.fromEntries(form.entries());
    const inputData: NameFormData = {
      first: formEntries.first as string,
      last: formEntries.last as string | "",
    };

    const firstNameError = validateFirstName(inputData.first);

    const newErrors = {
      first: firstNameError,
    };
    setErrors(newErrors);
    setTouched({ first: true, last: true });

    if (!firstNameError) {
      setFullName(inputData);

      if (formData && fullName) {
        const completeUserCreds = {
          firstName: fullName.first,
          lastName: fullName.last,
          ...formData,
        };
        setUser(completeUserCreds);
        console.log(completeUserCreds);
      }
      const userExists = await checkUserExists(formData.email);
      if (userExists) {
        alert("User with this email already exists. Please log in instead.");
        router.push("/login");
      } else {
        await registerUser();
      }
    }
  };

  const handleGoogleSignUp = () => {
    console.log("Continue with Google clicked");
    alert("Continue with Google clicked");
  };

  const handleResetPassword = () => {
    alert("Reset Password clicked");
  };

  const handleLogInAccount = () => {
    router.push("/login");
  };

  return (
    <div className="text-foreground">
      {showSignUpPage && (
        <SignUpPage
          heroImageSrc="https://images.unsplash.com/photo-1642615835477-d303d7dc9ee9?w=2160&q=80"
          onSignUp={handleSignUp}
          onGoogleSignUp={handleGoogleSignUp}
          onResetPassword={handleResetPassword}
          onLogInAccount={handleLogInAccount}
          onBlur={handleBlur}
          onChange={handleChange}
          errors={errors}
          touched={touched}
          passwordStrength={passwordStrength}
          toggle={submitSuccess}
        />
      )}
      {showOnBoardingNamePage && (
        <OnBoardingNamePage
          title={"Tell us who you Are?"}
          toggle={submitSuccess}
          onBlur={handleBlur}
          onChange={handleChange}
          errors={errors}
          touched={touched}
          onNameInput={handleNameInput}
        />
      )}
    </div>
  );
};

export default RegisterPage;
