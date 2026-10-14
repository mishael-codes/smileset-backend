import { MedusaContainer } from "@medusajs/framework";
import {
  ContainerRegistrationKeys,
  MedusaError,
  ProductStatus,
} from "@medusajs/framework/utils";
import {
  createProductCategoriesWorkflow,
  createProductOptionsWorkflow,
  createProductsWorkflow,
} from "@medusajs/medusa/core-flows";

type SeedProductInput = {
  title: string;
  handle: string;
  description: string;
  categoryId: string;
  image: string;
  price: number;
  metadata?: Record<string, string | number | boolean>;
};

const shapes = ["Almond", "Coffin", "Stiletto", "Square", "Oval"];
const sizes = ["XS", "S", "M", "L", "Custom"];

function createNailVariants(
  product: SeedProductInput,
  availableSizes: string[],
) {
  return shapes.flatMap((shape) =>
    availableSizes.map((size) => ({
      title: `${shape} / ${size}`,
      sku: `${product.handle}-${shape}-${size}`
        .toUpperCase()
        .replaceAll(" ", "-"),
      options: { Shape: shape, Size: size },
      prices: [{ currency_code: "ngn", amount: product.price }],
    })),
  );
}

export async function seedSmileSetProducts(
  container: MedusaContainer,
  shippingProfileId: string,
  salesChannelId: string,
) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY) as {
    graph: (input: { entity: string; fields: string[] }) => Promise<{
      data: Array<{
        id: string;
        name?: string;
        title?: string;
        handle?: string;
        values?: unknown[];
      }>;
    }>;
  };
  const categoryNames = [
    "French Tip",
    "Cat-Eye",
    "Floral & Nature",
    "Bold Prints",
    "Aura & Glitz",
  ];
  const { data: existingCategories } = await query.graph({
    entity: "product_category",
    fields: ["id", "name"],
  });
  const missingCategories = categoryNames.filter(
    (name) => !existingCategories.some((category) => category.name === name),
  );
  const { result: createdCategories } = missingCategories.length
    ? await createProductCategoriesWorkflow(container).run({
        input: {
          product_categories: missingCategories.map((name) => ({
            name,
            is_active: true,
          })),
        },
      })
    : { result: [] };
  const categoryResult = [...existingCategories, ...createdCategories];

  const categoryId = (name: string) =>
    categoryResult.find((category) => category.name === name)!.id;

  const { data: existingOptions } = await query.graph({
    entity: "product_option",
    fields: ["id", "title", "values.value"],
  });
  const missingOptions = [
    { title: "Shape", values: shapes },
    { title: "Size", values: sizes },
  ].filter(
    (option) =>
      !existingOptions.some((existing) => existing.title === option.title),
  );
  const { result: createdOptions } = missingOptions.length
    ? await createProductOptionsWorkflow(container).run({
        input: { product_options: missingOptions },
      })
    : { result: [] };
  const optionResult = [...existingOptions, ...createdOptions];
  const shapeOption = optionResult.find((option) => option.title === "Shape")!;
  const sizeOption = optionResult.find((option) => option.title === "Size")!;
  const availableSizes =
    Array.isArray(sizeOption.values) && sizeOption.values.length
      ? sizeOption.values
          .map((value) =>
            typeof value === "string"
              ? value
              : (value as { value?: string }).value,
          )
          .filter((value): value is string => Boolean(value))
      : sizes;

  const products: SeedProductInput[] = [
    {
      title: "Classic French Tip",
      handle: "classic-french-tip",
      description: "A clean, timeless French tip press-on nail set.",
      categoryId: categoryId("French Tip"),
      image: "/product-images/classic-french-tip.jpeg",
      price: 120.00,
      metadata: {
        tagline: "Timeless and polished",
        rating: 4.9,
        review_count: 24,
        collection: "French Tip",
        is_new: true,
        is_bestseller: true,
      },
    },
    {
      title: "Micro French",
      handle: "micro-french",
      description: "Minimal micro French tips for an understated finish.",
      categoryId: categoryId("French Tip"),
      image: "/product-images/micro-french.jpeg",
      price: 125.00,
      metadata: {
        tagline: "Minimal, never boring",
        rating: 4.8,
        review_count: 18,
        collection: "French Tip",
      },
    },
    {
      title: "Midnight Cat-Eye",
      handle: "midnight-cat-eye",
      description: "A reflective cat-eye set with a deep midnight finish.",
      categoryId: categoryId("Cat-Eye"),
      image: "/product-images/midnight-cat-eye.jpeg",
      price: 145.00,
      metadata: {
        tagline: "Catch the light",
        rating: 4.9,
        review_count: 21,
        collection: "Cat-Eye",
        is_new: true,
      },
    },
    {
      title: "Rose Cat-Eye",
      handle: "rose-cat-eye",
      description: "Soft rose shimmer with a magnetic cat-eye glow.",
      categoryId: categoryId("Cat-Eye"),
      image: "/product-images/rose-cat-eye.jpeg",
      price: 145.00,
      metadata: {
        tagline: "Soft shimmer",
        rating: 4.7,
        review_count: 12,
        collection: "Cat-Eye",
      },
    },
    {
      title: "Wildflower Press",
      handle: "wildflower-press",
      description:
        "Hand-painted wildflower details on a delicate neutral base.",
      categoryId: categoryId("Floral & Nature"),
      image: "/product-images/wildflower-press.jpeg",
      price: 150.00,
      metadata: {
        tagline: "A little garden",
        rating: 4.8,
        review_count: 16,
        collection: "Floral & Nature",
        is_new: true,
      },
    },
    {
      title: "Daisy Daydream",
      handle: "daisy-daydream",
      description: "Playful daisy accents for an easy everyday look.",
      categoryId: categoryId("Floral & Nature"),
      image: "/product-images/daisy-daydream.jpeg",
      price: 135.00,
      metadata: {
        tagline: "Bright and playful",
        rating: 4.8,
        review_count: 14,
        collection: "Floral & Nature",
      },
    },
    {
      title: "Cherry Check",
      handle: "cherry-check",
      description: "A bold cherry-red check pattern with a glossy finish.",
      categoryId: categoryId("Bold Prints"),
      image: "/product-images/cherry-check.jpeg",
      price: 140.00,
      metadata: {
        tagline: "Make an entrance",
        rating: 4.7,
        review_count: 11,
        collection: "Bold Prints",
      },
    },
    {
      title: "Graphic Swirl",
      handle: "graphic-swirl",
      description: "High-contrast graphic swirls for a statement manicure.",
      categoryId: categoryId("Bold Prints"),
      image: "/product-images/graphic-swirl.jpeg",
      price: 145.00,
      metadata: {
        tagline: "Statement energy",
        rating: 4.9,
        review_count: 19,
        collection: "Bold Prints",
        is_bestseller: true,
      },
    },
    {
      title: "Pink Aura",
      handle: "pink-aura",
      description: "A softly diffused pink aura set with luminous depth.",
      categoryId: categoryId("Aura & Glitz"),
      image: "/product-images/pink-aura.jpeg",
      price: 150.00,
      metadata: {
        tagline: "Soft focus",
        rating: 4.9,
        review_count: 22,
        collection: "Aura & Glitz",
        is_bestseller: true,
      },
    },
    {
      title: "Gold Dust",
      handle: "gold-dust",
      description: "Glittering gold accents over a sheer, glossy base.",
      categoryId: categoryId("Aura & Glitz"),
      image: "/product-images/gold-dust.jpeg",
      price: 155.00,
      metadata: {
        tagline: "A touch of sparkle",
        rating: 4.8,
        review_count: 15,
        collection: "Aura & Glitz",
        is_new: true,
      },
    },
  ];

  const { data: existingProducts } = await query.graph({
    entity: "product",
    fields: ["id", "handle"],
  });
  const existingHandles = new Set(
    existingProducts.map((product) => product.handle),
  );
  const productsToCreate = products.filter(
    (product) => !existingHandles.has(product.handle),
  );

  if (productsToCreate.length === 0) {
    return;
  }

  await createProductsWorkflow(container).run({
    input: {
      products: [
        ...productsToCreate.map((product) => ({
          title: product.title,
          handle: product.handle,
          description: product.description,
          category_ids: [product.categoryId],
          status: ProductStatus.PUBLISHED,
          shipping_profile_id: shippingProfileId,
          images: [{ url: product.image }],
          metadata: product.metadata,
          options: [{ id: shapeOption.id }, { id: sizeOption.id }],
          variants: createNailVariants(product, availableSizes),
          sales_channels: [{ id: salesChannelId }],
        })),
      ],
    },
  });
}
