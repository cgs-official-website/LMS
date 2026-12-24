import { useEffect, useState } from "react";
import { GraduationCap } from "lucide-react";

import PanelLayout from "../components/common/PanelLayout";
import api from "../services/api";

export default function StudentPanelLayout({ links }) {
  const [access, setAccess] = useState({
    hasEnrollment: false,
    hasAvailableCourses: false,
  });

  useEffect(() => {
    let active = true;

    async function loadAccess() {
      try {
        const response = await api.get(
          "/student/sponsored-courses/access"
        );

        if (active) {
          setAccess(response.data);
        }
      } catch (error) {
        console.error(
          "Unable to load sponsored course access:",
          error
        );
      }
    }

    loadAccess();

    return () => {
      active = false;
    };
  }, []);

  const dynamicLinks = [
    ...links,
    ...(access.hasEnrollment
      ? [
          {
            to: "/student/additional-learning",
            label: "Additional Learning",
            icon: GraduationCap,
          },
        ]
      : !access.hasEnrollment && access.hasAvailableCourses
      ? [
          {
            to: "/student/additional-learning",
            label: "Explore Sponsored Courses",
            icon: GraduationCap,
          },
        ]
      : []),
  ];

  return (
    <PanelLayout
      title="Student"
      links={dynamicLinks}
    />
  );
}