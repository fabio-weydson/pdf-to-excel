import { useTranslation } from "react-i18next";

export const Testimonials = () => {
  const { t } = useTranslation();

  const testimonials = [
    {
      name: "Ana Silveira",
      role: t("testimonials.roles.freelancer"),
      image: "https://randomuser.me/api/portraits/women/45.jpg",
      text: t("testimonials.ana"),
    },
    {
      name: "Carlos Silva",
      role: t("testimonials.roles.freelancer"),
      image: "https://randomuser.me/api/portraits/men/32.jpg",
      text: t("testimonials.carlos"),
    },
    {
      name: "Mariana Costa R.",
      role: t("testimonials.roles.accountant"),
      image: "https://randomuser.me/api/portraits/women/75.jpg",
      text: t("testimonials.mariana"),
    },
  ];

  return (
    <div className="w-full max-w-6xl mx-auto py-16 px-4">
      <h2 className="text-3xl font-bold text-center text-blue-900 mb-12">
        {t("testimonials.title")}
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {testimonials.map((item, idx) => (
          <div
            key={idx}
            className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-4 mb-6">
              <img
                src={item.image}
                alt={item.name}
                className="w-12 h-12 rounded-full object-cover ring-2 ring-blue-50"
              />
              <div>
                <h4 className="font-bold text-gray-900 text-sm">{item.name}</h4>
                <p className="text-xs text-gray-500 uppercase font-semibold tracking-wider">
                  {item.role}
                </p>
              </div>
            </div>
            <div className="relative">
              <span className="absolute -top-4 -left-2 text-4xl text-blue-100 font-serif">
                "
              </span>
              <p className="text-gray-600 text-sm leading-relaxed relative z-10 pl-2">
                {item.text}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
